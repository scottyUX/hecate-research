# E10 agent and eval servers on Nautilus (the Spark's ~/venvs/e10cx-agent and
# ~/venvs/e10cx-eval), plus kubectl for session and grading pods. No code:
# the e10cx-main pod clones advisor-models at $AM_SHA into /w/advisor-models.
FROM python:3.11-slim
RUN apt-get update && apt-get install -y --no-install-recommends git curl ca-certificates procps && \
    rm -rf /var/lib/apt/lists/*
ARG KUBECTL_VERSION=v1.34.2
RUN curl -fsSL -o /usr/local/bin/kubectl https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/amd64/kubectl && \
    chmod +x /usr/local/bin/kubectl && kubectl version --client
COPY e10_eval_requirements.txt /tmp/
RUN python -m venv /venvs/e10cx-eval && /venvs/e10cx-eval/bin/pip install --no-cache-dir -r /tmp/e10_eval_requirements.txt
# Agent: mini-swe-agent's dependencies plus Flask; litellm as on the Spark (1.109.1).
RUN python -m venv /venvs/e10cx-agent && /venvs/e10cx-agent/bin/pip install --no-cache-dir \
    flask requests pyyaml jinja2 "litellm==1.109.1" tenacity rich python-dotenv typer platformdirs \
    textual prompt_toolkit "openai!=1.100.0,!=1.100.1"
