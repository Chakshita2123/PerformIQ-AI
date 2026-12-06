FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# OpenMP runtime used by scikit-learn HistGradientBoostingRegressor
RUN apt-get update \
  && apt-get install -y --no-install-recommends libgomp1 \
  && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY main.py performiq_model.joblib ./

EXPOSE 8000

# Bind to 0.0.0.0 inside the container so other Compose services can reach it
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
