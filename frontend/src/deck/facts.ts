// Figures the slides and the landing page quote. They describe the project as it stands, so
// they are updated here, in one place, whenever the thing they count changes.

// The label library: what is loaded on the live site.
export const LIBRARY = {
  labels: 11,
  pages: 204,
  passages: "1,261",
};

// How the project is checked.
export const QUALITY = {
  tests: 72, // what ./run.sh test reports
  goldenQuestions: 31, // entries in backend/eval/golden.json
  checksOnAPullRequest: 4, // jobs in .github/workflows/check.yml
};

// Where it runs.
export const INFRASTRUCTURE = {
  resources: 27, // what `terraform state list` counts, data sources left out
  serverCostPerDay: "$0.72", // the EC2 server the function replaced, from Cost Explorer for 8 December 2026
};
