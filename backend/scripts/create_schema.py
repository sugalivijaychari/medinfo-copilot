"""Create the tables in Aurora DSQL and the database role the API signs in as.

    MEDINFO_DSQL_ENDPOINT=<cluster endpoint> MEDINFO_DSQL_USER=admin AWS_REGION=ap-south-1 \\
        python scripts/create_schema.py arn:aws:iam::<account>:role/medinfo-api

Run from the owner's machine, signed in to AWS as an identity allowed dsql:DbConnectAdmin;
`./deploy.sh schema` fills these in from Terraform. Safe to run again: tables, indexes, the
role and its link to the function's IAM role are each created only when missing.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import config  # noqa: E402
from app.store import schema  # noqa: E402

# The function's IAM role. Checked before it goes into a statement, which takes no parameters.
ROLE_ARN = re.compile(r"^arn:aws:iam::\d{12}:role/[\w+=,.@/-]+$")


def run(connection, statement: str) -> None:
    """One statement in its own transaction, as DSQL requires of DDL; waits for an index build."""
    print("  " + " ".join(statement.split())[:90])
    cursor = connection.execute(statement)
    job = cursor.fetchone() if cursor.description else None
    if job and "job_id" in job:
        built = connection.execute("CALL sys.wait_for_job(%s)", (job["job_id"],)).fetchone()
        if not built or not list(built.values())[0]:  # one Boolean: did the build succeed
            sys.exit("The index build failed. Drop that index, then run this script again.")


def add_api_role(connection, role_arn: str) -> None:
    role = schema.API_ROLE
    if not connection.execute("SELECT 1 FROM pg_roles WHERE rolname = %s", (role,)).fetchone():
        run(connection, f"CREATE ROLE {role} WITH LOGIN")
    linked = connection.execute(
        "SELECT 1 FROM sys.iam_pg_role_mappings WHERE pg_role_name = %s AND arn = %s",
        (role, role_arn)).fetchone()
    if not linked:
        run(connection, f"AWS IAM GRANT {role} TO '{role_arn}'")
    for statement in schema.API_ROLE_STATEMENTS:
        run(connection, statement)
    _check_api_role(connection)


def _check_api_role(connection) -> None:
    """Stop unless the role can use the schema and read and write every table."""
    role = schema.API_ROLE
    tests = [f"has_schema_privilege('{role}', 'public', 'USAGE')"] + [
        f"has_table_privilege('{role}', '{table}', '{privilege}')"
        for table in schema.TABLES for privilege in schema.ROW_PRIVILEGES]
    row = connection.execute(f"SELECT {' AND '.join(tests)} AS allowed").fetchone()
    if not row["allowed"]:
        sys.exit(f"{role} is missing a right it needs: {', '.join(tests)}")
    print(f"  checked: {role} can use the schema and read and write {', '.join(schema.TABLES)}")


def main() -> None:
    if len(sys.argv) != 2 or not ROLE_ARN.match(sys.argv[1]):
        sys.exit("Usage: create_schema.py <IAM role ARN of the API function>")
    if not config.DSQL_ENDPOINT or config.DSQL_USER != "admin":
        sys.exit("Set MEDINFO_DSQL_ENDPOINT, and MEDINFO_DSQL_USER=admin, first.")
    import aurora_dsql_psycopg
    from psycopg.rows import dict_row

    connection = aurora_dsql_psycopg.connect(host=config.DSQL_ENDPOINT, user="admin",
                                             autocommit=True, row_factory=dict_row)
    with connection:
        print("Tables and indexes")
        for statement in schema.DSQL_STATEMENTS:
            run(connection, statement)
        print(f"Role {schema.API_ROLE}, for {sys.argv[1]}")
        add_api_role(connection, sys.argv[1])
    print("Done.")


if __name__ == "__main__":
    main()
