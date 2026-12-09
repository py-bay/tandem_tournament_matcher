# Deployment (Kubernetes)

Statische React-App, ausgeliefert von nginx (Port 8080, non-root). Kein Backend:
alle Turnierdaten liegen **im localStorage des Browsers**. Sicherung über „Sichern“/„Laden“ oben in der App
(lesbare Textdatei, die sich wieder einlesen lässt).

1. Image: wird bei Push auf `main` per GitHub Actions nach `ghcr.io/py-bay/tandem_tournament_matcher:latest` gebaut
   (manuell: Actions → "Build image" → Run workflow). Package in GitHub auf *public* stellen
   oder ein `imagePullSecret` anlegen.
2. `kubectl create namespace tandem`
3. Host/IngressClass in `k8s.yaml` anpassen, dann `kubectl apply -f deploy/k8s.yaml`.

Lokal testen: `docker build -t tandem . && docker run -p 8080:8080 tandem`
