# The API as a container image. Built by deploy.sh and run on the EC2 instance.
FROM python:3.12-slim

# Where the embedding model is kept inside the image, so the container never downloads it
# when it starts and works without access to the model site.
ENV FASTEMBED_CACHE_PATH=/opt/models \
    MEDINFO_DATA_DIR=/data \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /srv

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Download the embedding model at build time.
RUN python -c "import os; from fastembed import TextEmbedding; \
TextEmbedding(model_name=os.getenv('MEDINFO_EMBED_MODEL', 'BAAI/bge-small-en-v1.5'))"

COPY app ./app
COPY scripts ./scripts
COPY eval ./eval

# The process runs as an ordinary user; /data is the only place it writes.
RUN useradd --create-home medinfo && mkdir -p /data && chown -R medinfo /data /opt/models
USER medinfo
VOLUME /data
EXPOSE 8000

# One worker: the search index lives in this process's memory.
# --proxy-headers: CloudFront sits in front and passes the visitor's address along.
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
