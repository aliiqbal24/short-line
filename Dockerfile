FROM python:3.13-alpine
WORKDIR /opt/shortline
COPY station.py index.html style.css art.js app.js ./
USER 65534:65534
EXPOSE 8462
HEALTHCHECK --interval=20s --timeout=3s --retries=3 CMD ["python","-c","import urllib.request; urllib.request.urlopen('http://127.0.0.1:8462/health', timeout=2)"]
CMD ["python","-B","-u","station.py","--host","0.0.0.0"]
