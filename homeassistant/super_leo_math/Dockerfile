FROM python:3.13-alpine
WORKDIR /app
COPY server.py ./
# scripts/push-ha-app.sh copies dist/ here as www/ when it installs the app.
COPY www ./www
ENV PYTHONUNBUFFERED=1
CMD ["python", "-B", "server.py", "--port", "8099", "--web", "/app/www", "--data", "/data"]
