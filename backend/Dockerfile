# The API as a container image. Built by deploy.sh. It runs as an AWS Lambda function, and the
# same image still runs on the EC2 instance until that server retires.
FROM python:3.12-slim

# The Lambda Web Adapter: a Lambda extension that turns each invocation into an ordinary HTTP
# request to the server below, and streams the reply back. Outside Lambda nothing starts it.
# Apache-2.0, published by AWS at github.com/awslabs/aws-lambda-web-adapter. Pinned by digest.
COPY --from=public.ecr.aws/awsguru/aws-lambda-adapter:1.1.0@sha256:17cfd08eff1dfea3f6a9a1e9c65fdac80aa4919b6085e746615530f43f57d2f1 \
     /lambda-adapter /opt/extensions/lambda-adapter

# Where the embedding model is kept inside the image, so the container never downloads it
# when it starts and works without access to the model site.
# On Lambda only /tmp can be written, so the function's settings point MEDINFO_DATA_DIR there.
# The adapter forwards to port 8000 and waits for /api/health to answer before the first request.
ENV FASTEMBED_CACHE_PATH=/opt/models \
    MEDINFO_DATA_DIR=/data \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    AWS_LWA_PORT=8000 \
    AWS_LWA_READINESS_CHECK_PATH=/api/health

WORKDIR /srv

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Download the embedding model at build time.
RUN python -c "import os; from fastembed import TextEmbedding; \
TextEmbedding(model_name=os.getenv('MEDINFO_EMBED_MODEL', 'BAAI/bge-small-en-v1.5'))"

COPY app ./app
COPY scripts ./scripts
COPY eval ./eval
# Compiled now, because on Lambda the function cannot write compiled files when it starts.
RUN python -m compileall -q app scripts

# The process runs as an ordinary user; /data is the only place it writes. Lambda runs it as a
# user of its own instead, so every file of the model must be readable by anyone.
RUN useradd --create-home medinfo && mkdir -p /data && chown -R medinfo /data /opt/models \
    && chmod -R a+rX /opt/models
USER medinfo
VOLUME /data
EXPOSE 8000

# One worker: the search index lives in this process's memory.
# --proxy-headers: CloudFront sits in front and passes the visitor's address along.
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
