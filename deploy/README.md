# Deployment (Kubernetes)

Statische React-App, ausgeliefert von nginx (Port 8080, non-root), geschützt per HTTP Basic Auth.
Alle Turnierdaten liegen **im localStorage des Browsers** – es gibt kein Backend.

1. Image: wird bei Push auf `main` per GitHub Actions nach `ghcr.io/py-bay/tandem_tournament_matcher:latest` gebaut
   (manuell: Actions → "Build image" → Run workflow). Package in GitHub auf *public* stellen
   oder ein `imagePullSecret` anlegen.
2. Passwort-Secret:
   ```sh
   htpasswd -c htpasswd turnier          # oder: docker run --rm httpd:2.4-alpine htpasswd -nbB turnier PASSWORT > htpasswd
   kubectl create namespace tandem
   kubectl -n tandem create secret generic tandem-htpasswd --from-file=htpasswd
   ```
3. Host/IngressClass in `k8s.yaml` anpassen, dann `kubectl apply -f deploy/k8s.yaml`.

Lokal testen: `docker build -t tandem . && docker run -p 8080:8080 -v $PWD/htpasswd:/etc/nginx/auth/htpasswd:ro tandem`
