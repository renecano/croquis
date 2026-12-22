# Croquis

> Physics-based reconstruction of traffic accidents, from what the investigator narrates, for the accident investigators at **CESVI México** (a road safety research center).
> **Illustrative reconstruction. It does not assign fault or estimate injuries; the investigator signs the report.**

The investigator narrates the event the way they write it in their reports. Croquis arranges it into a scene where every fact carries its citation or is marked as an assumption, reconstructs it with its own solver, shows it in 3D and assembles an expert report with the structure of CESVI's reports. **The AI organizes what was narrated, the physics decides the numbers and the 3D only plays them back.** The app is in Spanish.

- **Live:** <https://croquis-sage.vercel.app/cesvi>
- **Install on your own server:** [Installation on a CESVI server](#installation-on-a-cesvi-server)

Every figure in this file comes from a script in `eval/` whose output is versioned in `eval/results/`; the main ones are tied to the index [`eval/results/cifras.json`](eval/results/cifras.json), and `node eval/verificar_cifras.mjs` fails if any of them stops matching. Every technical decision has its ADR in `docs/adr/`.

![AXA in the Unity viewer, by day](docs/capturas/axa-escena-3d-dia.webp)

## The problem

A CESVI investigator receives a claim, reviews damage, positions and marks, calculates speeds and writes a report. They do it by hand, with spreadsheets and a sketch. CESVI provided **<!--cifra:corpus.reportes-->671<!--/cifra--> reports** for this project ([`eval/results/cesvi_corpus_extraccion.json`](eval/results/cesvi_corpus_extraccion.json)); the vocabulary, the structure of the expert report and the cases Croquis is measured with come from them.

CESVI asked for four things in this version: the 3D in Unity, the intermediate points and the starting point of the crash, objects that can be moved and terrain that affects the reconstruction.

## What it does

1. **Narrate.** The investigator writes or pastes their narrative. Before it leaves the browser, names, phone numbers, license plates, VINs, file numbers, policies and claim numbers are removed; the figures of the event (masses, distances, years) are kept. Claude organizes the text into facts with their verbatim citation; a checker discards any citation that is not in the text.
2. **Place.** On the map, one question at a time: where it happened, impact and final positions, the first hit, waypoints, objects and terrain (surfaces, speed bumps, real relief).
3. **Reconstruct.** The solver searches for the speeds that reproduce the evidence and gives their range. It says which evidence pins down each number, what remains an assumption and what share of the measured deformation the reconstruction explains. If two hypotheses do not fit together, it shows both and the investigator chooses.
4. **Watch.** The Unity viewer plays the result: trajectories, people, day and night, rain, and 3D editing that runs the solver again. The investigator pauses, replays, changes the speed and jumps to the moment of impact. After its first impact, each vehicle appears deformed with the crush profile the solver calculated.
5. **Compare.** Against CESVI's report, with the value and percentage of each difference; and, optionally, against the version a driver declares.
6. **Report.** The expert report comes out in PDF and Word with the structure of CESVI's reports, with the 3D pictures, the assumptions and the illustrative notice.

![3D editing: when an object is moved, the case is calculated again](docs/capturas/arrastrar-poste-3d.png)
![AXA 3 s after impact: the rear of the pickup that was hit, with the solver's damage](docs/capturas/axa-danos-vehiculo-b.webp)

## What it does not do

- It does not assign fault or say who is lying.
- It does not estimate injuries or show graphic content of injured people.
- It does not invent numbers: whatever the report or the investigator does not provide enters as a declared assumption, with its justification and its range.
- It does not replace the investigator: they choose between hypotheses, correct the scene and sign.
- Unity does not calculate: all motion comes from the solver's result.

## How to try it

### Live

<https://croquis-sage.vercel.app/cesvi>. Open the AXA case (A2010930) or start a «Caso nuevo» (new case). The [report reproduction](https://croquis-sage.vercel.app/cesvi/reproduccion) shows the <!--cifra:er4.prueba-->205<!--/cifra--> cases of the frozen test set. The pages of the earlier product (`/demo`, `/relato`, `/visor`, `/croquis`, `/publico`, `/historia`) lead to the home page.

### Locally (Windows, PowerShell)

Requirements: Node 24.12, pnpm 12, Python 3.14 and uv (versions in [`docs/adr/0001-stack.md`](docs/adr/0001-stack.md)).

```powershell
pnpm install
uv sync --all-packages --all-groups
pnpm dev                      # http://localhost:3000/cesvi
```

- **Without a Claude key,** the AXA case and the report reproduction work in full; reading a new narrative with Claude needs the key.
- **With a key:** copy `.env.example` to `.env.local` and set your `ANTHROPIC_API_KEY`. There is a daily spending cap, which reserves the maximum cost of each reading before doing it ([ADR 0140](docs/adr/0140-tope-de-gasto-con-reserva.md)), and an hourly request limit per route.
- **The 3D** downloads the Unity build and the models from Vercel Blob; without a network, the three.js backup viewer is used.

Tests:

```powershell
pnpm test                                   # TypeScript (Vitest)
uv run pytest -n auto                       # Python (solver reference)
pnpm --filter @croquis/web test:e2e         # Playwright, one e2e per main flow
dotnet test apps/visor-unity/tests/Croquis.Core.Tests -c Release   # viewer core
node eval/verificar_cifras.mjs              # the published figures against eval/results
```

The desktop viewer and the Unity builds are not compiled in CI; they are published with `tools/unity/`.

## Installation on a CESVI server

The step-by-step for CESVI to run Croquis on its own server, without Vercel or Vercel Blob. It uses the same local mode as the backup demo ([`LEEME-DEMO-LOCAL.md`](LEEME-DEMO-LOCAL.md), ADR 0120): the Unity viewer and the vehicle models are served from the server itself. These steps were written from that mode, which was tested; they have not yet been run on a CESVI server.

### Assumptions

CESVI did not provide any of the data in this table. If your infrastructure is different, change the value and the rest stays the same.

| What                   | Assumption                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------ |
| Operating system       | Ubuntu Server 24.04 LTS, x86-64                                                      |
| Machine                | 4 vCPU, 8 GB of RAM (16 GB for faster builds) and 40 GB of disk                      |
| Address                | `croquis.cesvi.com.mx` (replace it with yours in every step)                         |
| Access                 | CESVI's internal network or VPN; if opened to the internet, with a password (step 7) |
| Outbound internet      | HTTPS to the services in the "What goes out to the internet" table                   |
| User and folder        | System user `croquis`, code in `/opt/croquis/app`                                    |
| Web server             | Nginx in front of Croquis; Croquis only listens on `127.0.0.1:3000`                  |
| Certificate            | Let's Encrypt if the address is public; if internal, CESVI's internal certificate    |
| Investigators' browser | A recent Google Chrome (the Unity 3D is tested there)                                |
| Keys                   | CESVI's own (Claude and, if wanted, Esri). Never those of the Croquis team           |

### 1. Prepare the server

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl ca-certificates nginx
```

### 2. Node 24 and pnpm

```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pnpm@12.11.2
node --version    # v24.x
pnpm --version    # 12.11.2
```

These are the repository's versions (`package.json` and [`docs/adr/0001-stack.md`](docs/adr/0001-stack.md)). Python and uv are not needed to serve the app: only for the tests of the solver reference.

### 3. User and code

```bash
sudo useradd --system --create-home --home-dir /opt/croquis --shell /bin/bash croquis
sudo -u croquis git clone --depth 1 \
  https://github.com/renecano/croquis.git /opt/croquis/app
```

This downloads the latest version of `main`. `--depth 1` downloads only the current version and not the history.

### 4. Keys and configuration

Each key belongs to CESVI and is paid from its account:

- **Claude** (required to read new narratives): at <https://console.anthropic.com>, an API key, with a monthly spending limit in the console. Without it, the AXA case, the sample cases with their saved reading, the reconstruction, the 3D and the expert report all work.
- **Esri** (optional): in ArcGIS Location Platform. One Basemaps-only key, with the server's address as referrer, for the satellite photo of the ground in the 3D (`NEXT_PUBLIC_ESRI_API_KEY`). Another, geocoding-only and server-only, as a backup for the place search (`ESRI_GEOCODE_API_KEY`). Without them, the 3D uses the street map and the search uses OpenStreetMap services.

Create the file and protect it:

```bash
sudo -u croquis nano /opt/croquis/app/apps/web/.env.local
sudo chmod 600 /opt/croquis/app/apps/web/.env.local
```

With this content:

```ini
ANTHROPIC_API_KEY=
CROQUIS_LLM_MODEL=claude-sonnet-5-5
# Daily spending cap in USD; 0 turns off reading with Claude
CROQUIS_LLM_DAILY_BUDGET_USD=2
# Readings per hour per IP address
CROQUIS_LLM_RATE_LIMIT_PER_HOUR=20
# Optional (Esri)
NEXT_PUBLIC_ESRI_API_KEY=
ESRI_GEOCODE_API_KEY=
# The site's public address
NEXT_PUBLIC_SITE_URL=https://croquis.cesvi.com.mx
```

- The file does not go into git (`.gitignore`), and the app never shows or copies it.
- The `NEXT_PUBLIC_` variables end up inside the build: if they change, you must build again (step 5). The others are read at startup: restarting the service is enough.
- Upstash Redis is not needed. Without it, the day's spending is kept in a file on the server and the hourly limit in memory; the latter goes back to zero when the service restarts.

### 5. Install and build

```bash
sudo -iu croquis
cd /opt/croquis/app
pnpm install --frozen-lockfile
node tools/unity/visor-local.mjs preparar
CROQUIS_VISOR=local pnpm --filter @croquis/web build
grep '"base"' apps/web/public/visor-unity/local/manifest.json    # must say "base": "/"
exit
```

- `preparar` downloads the Unity viewer once from the public GitHub release (about 36 MB) and leaves it inside the app, with the vehicle models. Nothing comes from Vercel Blob.
- `CROQUIS_VISOR=local` is what makes the app use that copy. Without it, the 3D would request it from Vercel Blob.
- The build takes a few minutes. If Next.js stops the first time with a security notice, run the same command again: it continues.

### 6. Croquis as a service

`/etc/systemd/system/croquis.service`:

```ini
[Unit]
Description=Croquis
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=croquis
WorkingDirectory=/opt/croquis/app/apps/web
Environment=NODE_ENV=production
ExecStart=/usr/bin/node node_modules/next/dist/bin/next start -p 3000 -H 127.0.0.1
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now croquis
sudo systemctl status croquis       # active (running)
journalctl -u croquis -f            # the live log
```

### 7. Nginx and HTTPS

`/etc/nginx/sites-available/croquis`:

```nginx
server {
    listen 80;
    server_name croquis.cesvi.com.mx;

    # Room for the app's requests; the report PDF is read in the browser, not uploaded
    client_max_body_size 10m;

    # If Croquis is opened outside the internal network (optional step below):
    # auth_basic "Croquis";
    # auth_basic_user_file /etc/nginx/croquis.htpasswd;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        # Overwrite, do not append: the hourly limit takes the first IP in this header
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/croquis /etc/nginx/sites-enabled/croquis
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

- **HTTPS with a public address:** `sudo apt install -y certbot python3-certbot-nginx` and `sudo certbot --nginx -d croquis.cesvi.com.mx`. Certbot adds the HTTPS block and renews on its own.
- **HTTPS with an internal address:** put CESVI's internal certificate in a `listen 443 ssl;` block with `ssl_certificate` and `ssl_certificate_key`, and the same `location /`.
- **Password (if opened outside the internal network):** Croquis has no accounts yet. Run `sudo apt install -y apache2-utils` and `sudo htpasswd -c /etc/nginx/croquis.htpasswd perito` (it asks for the password), remove the `#` from the two `auth_basic` lines and reload Nginx.
- **Firewall:** `sudo ufw allow OpenSSH`, `sudo ufw allow 'Nginx Full'` and `sudo ufw enable`. Port 3000 stays closed to the outside.

### 8. Check

```bash
S=https://croquis.cesvi.com.mx
curl -s $S/visor-unity/manifest.json | grep '"base": "/"'                    # the 3D comes from the server
curl -s -o /dev/null -w "%{http_code}\n" $S/modelos/vehiculos/vehiculos.json  # 200
curl -s -o /dev/null -w "%{http_code}\n" $S/cesvi/casos/a2010930              # 200
```

(With a password, add `-u perito` to each `curl`.) Then, in Chrome, at `https://croquis.cesvi.com.mx/cesvi`:

1. Open the AXA case: the 3D loads and plays.
2. Download the expert report in PDF and in Word.
3. «Caso nuevo» (new case), paste a narrative and press «Leer la narración» (read the narrative): if it reads it, the Claude key is set up correctly.

### What goes out to the internet

| From        | To                                                                          | What for                                                |
| ----------- | --------------------------------------------------------------------------- | ------------------------------------------------------- |
| The server  | `api.anthropic.com`                                                         | Reading the narrative (the text, without personal data) |
| The server  | `nominatim.openstreetmap.org`, `photon.komoot.io`, `geocode-api.arcgis.com` | Finding the place by its name                           |
| The server  | `overpass-api.de`, `api.openstreetmap.org`, `router.project-osrm.org`       | The streets of the place and the routes                 |
| The server  | `copernicus-dem-30m.s3.amazonaws.com`                                       | The terrain relief                                      |
| The server  | `github.com`, `registry.npmjs.org`, `deb.nodesource.com`                    | Only when installing and updating                       |
| The browser | `tiles.openfreemap.org`, `ibasemaps-api.arcgis.com`                         | The map tiles and the satellite photo                   |

Names, phone numbers, license plates, VINs, file numbers, policies and claim numbers are removed in the browser before the text is sent to Claude. Croquis does not store the cases on the server: today each case lives in the browser of whoever creates it. Only `.env.local` and the day's spending counter stay on the server; back up `.env.local`.

### Update to a new version

```bash
sudo -iu croquis
cd /opt/croquis/app
git fetch --depth 1 origin main && git reset --hard FETCH_HEAD
pnpm install --frozen-lockfile
node tools/unity/visor-local.mjs preparar
CROQUIS_VISOR=local pnpm --filter @croquis/web build
exit
sudo systemctl restart croquis
```

`reset --hard` leaves `.env.local` and everything not in git untouched; the day's spending counter may go back to zero. To return to an earlier version, replace `main` with its tag or commit.

### If something fails

| What happens                                                     | What to do                                                                                                              |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| The build stops with a security notice                           | Run the same command again (step 5)                                                                                     |
| The 3D does not load, or the manifest does not say `"base": "/"` | Repeat `preparar` and build with `CROQUIS_VISOR=local`; restart the service                                             |
| «Caso nuevo» says there is no AI reading                         | Check `ANTHROPIC_API_KEY` in `apps/web/.env.local`, the daily cap and outbound access to `api.anthropic.com`; restart   |
| The map comes out blank                                          | The investigator's browser cannot reach `tiles.openfreemap.org`; the scene can still be placed                          |
| The satellite photo does not appear in the 3D                    | `NEXT_PUBLIC_ESRI_API_KEY` is missing or its referrer is not the server's address; after changing it, build again       |
| `502 Bad Gateway`                                                | The service is not running: `sudo systemctl status croquis` and `journalctl -u croquis -n 100`                          |
| All investigators hit the hourly limit at the same time          | Check that Nginx sends `X-Forwarded-For $remote_addr` (step 7); if they all go out through the same IP, raise the limit |

## Measured results

### Against CESVI's reports (E-R4 v4)

Croquis is given only the narrative of each report, without its conclusions, and what it obtains is compared with what CESVI concluded. The test set is 205 reports set aside before tuning anything. Measurement: [`eval/results/cesvi_r4_v4_reproduccion_prueba.json`](eval/results/cesvi_r4_v4_reproduccion_prueba.json); the four versions side by side, in [`cesvi_r4_v4_comparacion.json`](eval/results/cesvi_r4_v4_comparacion.json).

| What is compared                                         | Croquis                                                          | Baseline                                                                         |
| -------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Crash type, against the report's title                   | <!--cifra:er4.modalidad_titulo-->91 of 156 (58.3 %)<!--/cifra--> | <!--cifra:er4.regla_simple-->58 of 156 (37.2 %)<!--/cifra--> (always "rear-end") |
| Crash type, against the label from reading the report    | 80 of 190 (42.1 %)                                               | 35.3 % (always "other")                                                          |
| Crash types with a collision between vehicles or objects | 74 of 123 (60.2 %)                                               | 37.4 % (always "rear-end")                                                       |
| Contact zones the report gives and Croquis finds         | 222 of 312 (71.2 %)                                              | —                                                                                |
| Zones Croquis gives that are in the report               | 222 of 362 (61.3 %)                                              | —                                                                                |
| First impact of the sequence                             | 92 of 135 (68.1 %)                                               | —                                                                                |
| Full sequence                                            | 69 of 135 (51.1 %)                                               | —                                                                                |
| Reports that are reconstructed and shown in 3D           | 205 of 205                                                       | —                                                                                |
| Speeds from deformation                                  | 0 of 5                                                           | The narratives do not include the width L                                        |

The crash type against the title comes from [`cesvi_r4c_titulo_prueba.json`](eval/results/cesvi_r4c_titulo_prueba.json). v4 gives the same as v3 on all these axes: between the two, the solver changed, not the reading or the rules.

**Reversing** ([`cesvi_r4_reversa.json`](eval/results/cesvi_r4_reversa.json)). The narrative without conclusions does not say who was backing up, so the "reversing" crash type stays at 0 of 9. Given who was backing up according to the report itself, the hit lands on the rear of the vehicle in 9 of 12 test reports (21 of 26 in development) among those with rear damage.

**Pileups** ([`cesvi_r4b_carambolas_prueba.json`](eval/results/cesvi_r4b_carambolas_prueba.json)). Of 33 test reports with three or more vehicles, all 33 are reconstructed and shown in 3D; <!--cifra:carambolas.prueba-->22 of 31<!--/cifra--> subsequent impacts occur (in development, <!--cifra:carambolas.desarrollo-->42 of 55<!--/cifra-->; with the first version, 2 of 32). Until 2026-11-26 it said 21 of 31 and 44 of 55: the class and mass taken from the vehicle model (#311) changed in which cases a phantom collision occurred in the preliminary reconstruction that places vehicles without a position from the investigator; with that collision fixed (#323), one impact is recovered and three are added, and in four case files the subsequent impact still does not occur (pending in the solver). Before 2026-11-23 it said 20 of 31 and 40 of 55. Since round 4, where the evidence does not pin down a speed, the typical one for the road is assumed according to its class in the text about the place (LGMSV, Mexico's general road safety law: highways 80 to 110 km/h, streets 30), declared with its range; with that, in the test set one highway and one street gain their subsequent impact, and another street loses it. In development, the mass from each model's manufacturer sheet also counts.

### The app's five examples, in the browser

| Example                     | Figure                                                      | Where it comes from                                                                                     |
| --------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Intersection at night       | <!--cifra:ejemplos.crucero-->20 km/h (1–27)<!--/cifra-->    | [`t11/ejemplos.json`](eval/results/t11/ejemplos.json)                                                   |
| Rear-end with deformation   | <!--cifra:ejemplos.alcance-->53 km/h (44–53)<!--/cifra-->   | [`verif-produccion/ejemplos-2026-11-28.json`](eval/results/verif-produccion/ejemplos-2026-11-28.json)   |
| Pileup at night in the rain | <!--cifra:ejemplos.carambola-->24 km/h (20–32)<!--/cifra--> | [`verif-produccion/ejemplos-2026-11-28.json`](eval/results/verif-produccion/ejemplos-2026-11-28.json)   |
| Reversing on a slope        | <!--cifra:ejemplos.reversa-->20 km/h (17–26)<!--/cifra-->   | [`t11/ejemplos.json`](eval/results/t11/ejemplos.json)                                                   |
| Post on a dirt road         | <!--cifra:ejemplos.poste-->50 km/h (47–52)<!--/cifra-->     | [`verif-produccion/ejemplos-poste-427-1.json`](eval/results/verif-produccion/ejemplos-poste-427-1.json) |

Each one is that of the vehicle named in the index (`eval/results/cifras.json`), measured in the browser as the investigator would place it; the other vehicles and the details are in those files.

### AXA A2010930, with its two readings

| Reading                                                                                   | CESVI      | Croquis                                         | Difference                                |
| ----------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------- | ----------------------------------------- |
| CESVI's method, from the separation of the debris                                         | 60.27 km/h | 60.27 km/h                                      | 0                                         |
| CESVI's method, from deformation                                                          | 63.15 km/h | 63.90 km/h                                      | +0.75 km/h                                |
| Physical reconstruction, «La más cercana al daño medido» (closest to the measured damage) | 63.15 km/h | <!--cifra:axa.v2-->57 km/h (55–79)<!--/cifra--> | −6.28 km/h, −9.94 % (56.87 against 63.15) |
| Alternative, «Cuadra con el reposo supuesto» (fits the assumed rest position)             | 63.15 km/h | 34.44 km/h                                      | assumption                                |

- **Where it comes from:** the reproduction of the method, from [`axa_diagnostico.json`](eval/results/axa_diagnostico.json); the physical reconstruction, from [`axa_rango_estable.json`](eval/results/axa_rango_estable.json) (20 seeds, 32 simulations); the two hypotheses, from [`w8/axa_hipotesis.json`](eval/results/w8/axa_hipotesis.json), dated November 14: after that only the ranges changed ([`w8/t3_comparacion.json`](eval/results/w8/t3_comparacion.json)).
- **Decimals:** the reconstruction is shown in whole numbers and CESVI's method with two decimals ([ADR 0138](docs/adr/0138-formateador-unico-y-cifras-publicadas.md)).
- **Stability:** with 20 seeds, the best fit and its range do not move (0 km/h of difference between seeds).
- **Why two hypotheses:** the rest position the report does not give (assumed) and the measured deformation do not fit together. The investigator chooses; until they do, the one closest to the measured damage is shown. It has that name, and not "fits the damage", because it sits at the low edge of what that deformation explains; the app says so next to the figure.
- **The range is not a guarantee.** In fabricated cases with a known true speed, p10–p90 contained it <!--cifra:cobertura.rango-->404 of 579 (69.8 %)<!--/cifra--> of the times, and the expected share is about 80 % ([`t3_cobertura.json`](eval/results/t3_cobertura.json), 200 cases per scene; with the impact assumptions fixed, as before Batch 3, it was 348 of 579, 60.1 %). The investigator reads this among the limits and in the expert report. **In side collisions the range tends to fall short at the top:** of the 34 cases that left the range with the solver fix (#369), 28 are side collisions, 23 of them with the true speed above p90 ([`t3_cobertura_detalle`](eval/results/t3_cobertura_detalle/main_vs_369.txt)).
- **Sampled assumptions:** restitution, impulse ratio and post-impact drag enter the range with their intervals ([ADR 0139](docs/adr/0139-supuestos-del-impacto-en-el-rango.md)).
- Nothing is adjusted to match the report.

### Solver and viewer

| What                                                                | Result                                                                                                                              | Where                                                                 |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Parity of the TS solver with the Python reference                   | <!--cifra:paridad.numeros-->89,710<!--/cifra--> numbers in <!--cifra:paridad.escenas-->14<!--/cifra--> scenes, maximum difference 0 | [`e7_parity.json`](eval/results/e7_parity.json)                       |
| The same result in Chromium, Firefox and WebKit (E8)                | bit-for-bit identical in 14 of 14 scenes, both the solver and the baking (2026-11-15)                                               | [`e8_determinism.json`](eval/results/e8_determinism.json)             |
| Full AXA result in the browser (8 GB laptop)                        | median of 5.1 s in three runs (2026-11-15), target ≤ 10 s                                                                           | [`axa_tiempo_navegador.json`](eval/results/axa_tiempo_navegador.json) |
| Unity viewer on the web, medium level, laptop with Intel UHD, 1080p | 64.7 and 62.1 fps in the reference scene (day/night)                                                                                | [`e6_unity_media.json`](eval/results/e6_unity_media.json)             |
| The same in a pileup (the heaviest scene)                           | 59.6 and 56.3 fps: does not reach 60                                                                                                | [`e6_unity_media.json`](eval/results/e6_unity_media.json)             |
| Desktop viewer, high level, RTX 4070 Laptop, 1080p                  | 312 to 415 fps in AXA, pileup and side collision                                                                                    | [`e6_unity_escritorio.json`](eval/results/e6_unity_escritorio.json)   |

The fps figures are from the build before the one published today, which already includes the damage on the bodywork; they have not been measured again with the current one. The current one weighs 69.4 MB (31.2 MB with Brotli) and starts in 12.7 s on the laptop ([`unity_build.json`](eval/results/unity_build.json)).

Reversing is reconstructed at the speed of a backing maneuver (<!--cifra:reversa.velocidad-->5.68 km/h (3.06–9.07)<!--/cifra-->; NHTSA, DOT HS 811 024) when the investigator does not provide it: [`t3_3_reversa.json`](eval/results/t3_3_reversa.json).

The evaluations from before the work with CESVI (E1 to E9: extraction from narratives, stiffness by class, pedestrian throw, damage against real cars) are still in `eval/results/` (`e1_*` to `e9_*`).

## Repo map

- `apps/web`: Next.js. `/cesvi` is the product; `/api/cesvi` and `/api/relieve`, its routes.
- `apps/visor-unity`: the 3D viewer. `Croquis.Core` does not depend on Unity and is tested with `dotnet test`.
- `packages/scene-schema`: the contracts (`escena`, `resultado` and `caso3d`) in JSON Schema. Zod, Pydantic and C# are generated; they are not edited by hand.
- `packages/cesvi`: from the case file to the scene, reconstruction, hypotheses, comparison with the report and expert report.
- `packages/solver-ts`: the production solver. `solver/`: the Python reference.
- `packages/extraction`, `extraction/` and `packages/croquis-2d`: reading the narrative and the 2D sketch.
- `packages/viewer`: the three.js viewer, frozen as a backup.
- `tools/unity`: viewer builds, publishing and measurements; `tools/demo-local`: the local demo.
- `eval`: evaluation scripts and `eval/results/`, with what was measured. `data`: data with its source registry. `assets`: assets and their registry.
- `docs/adr/`: the technical decisions. `docs/physics.md`: the physics, with its sources. `docs/capturas/`: the images in this file.

## Data and assets

Full registry: [`data/SOURCES.md`](data/SOURCES.md) (data) and [`assets/ASSETS.md`](assets/ASSETS.md) (assets), with origin, URL, date, license and script.

| What                                      | Source                                    | License or terms                                                                   |
| ----------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------- |
| 671 traffic accident reports              | CESVI México                              | Free to use for this project; the raw batches are not in git because of their size |
| Stiffness by class, inertias, crash tests | NHTSA (Vehicle Crash Test Database, CISS) | US public domain                                                                   |
| Backing speed                             | NHTSA, DOT HS 811 024                     | US public domain                                                                   |
| Friction, perception-reaction, throw      | Literature cited in `docs/physics.md`     | Cited; not redistributed                                                           |
| Streets and maps                          | OpenStreetMap                             | ODbL, with attribution in every view                                               |
| Relief                                    | INEGI, Copernicus GLO-30 and SRTM         | Open; the terms of each in `data/SOURCES.md`                                       |
| Human bodies                              | MakeHuman                                 | CC0                                                                                |
| Textures, trees and skies                 | Poly Haven                                | CC0                                                                                |
| Typefaces                                 | Geist and Roboto                          | SIL OFL 1.1                                                                        |

The vehicle models are generic by class, without logos or brands.

## Responsible AI

Details in [`docs/responsible-ai.md`](docs/responsible-ai.md).

- **The AI only organizes:** it produces the scene. It does not generate geometry, trajectories or physical numbers.
- **Every fact carries its source:** the verbatim citation, or the assumption mark with its justification.
- **Personal data:** removed in the browser before the text is sent to Claude.
- **No blame or diagnoses:** the notices say what does not fit the evidence and what is worth reviewing, never who was at fault.
- **Illustrative notice** in every view and every export.
- **Every difference with a CESVI report** is shown with its value and percentage.

## Limits

- **The narrative rules.** If it does not say who was backing up or does not include the damaged width, Croquis does not guess: that is why reversing and speeds from deformation stay at zero in E-R4.
- **Stiffness from another fleet.** Stiffness by class comes from tests of vehicles in the United States.
- **Rollover.** A rollover without a collision is not reconstructed: the app says so and leaves the sketch and the expert report without a speed figure (`packages/cesvi/src/volcadura.ts`). With a collision, the solver decides whether a vehicle rolls over, but does not integrate the rotation over time; the 3D illustrates it.
- **The animation's rest position.** The simulation does not always end at the rest position the investigator marked. The 2D and the 3D mark the measured rest position with a dotted line, and the limits say how many meters away it ends; if it is more than one lane width (3 m), the app warns about it next to the figure (`packages/cesvi/src/candado.ts`, `REPOSO_LEJOS_M`). Making the simulation end at the measured rest position is a pending solver fix.
- **When the evidence does not add up.** If the animation does not show what the figure says, Croquis does not present the speed and says why (the lock). If a measured speed does not fit the positions, the app shows the physical reconstruction without it and the conflict in plain sight.
- **Reversing.** The vehicle arrives at constant speed: starting from a standstill is not modeled. The assumed speed comes from routine backing maneuvers, not from ones that ended in a crash.
- **Damage in the 3D.** The viewer deforms the bodywork with the solver's profile ([ADR 0117](docs/adr/0117-el-dano-del-solver-en-unity.md)). When the investigator does not enter the C1–C6 measurements, that profile is an even estimate across the whole width: the damage looks like a uniform dent, not like the real sheet metal.
- **Two nearly equal solutions.** In the post example, the solver finds two solutions that fit the evidence almost equally well («La que mejor cuadra con la evidencia» and «… · otra solución»). The browser shows the Sentra's at <!--cifra:ejemplos.poste-->50 km/h (47–52)<!--/cifra--> (the published one, measured twice in production and in batch 14), and the table without a browser (`eval/results/ejemplos_en_su_lugar/cifras.json`) takes the other, 53 km/h (48–59), with the Mazda at the limit of its heading. The comparison of the batches marks it as «distinta contra la tabla» (different from the table) ([`t14-visor/comparacion.json`](eval/results/t14-visor/comparacion.json)); the published figure is the browser's.
- **A speed the reconstruction does not pin down.** If a vehicle's range is wider than its midpoint (the motorcycle in case 5 of the demo, 28–122 km/h), its best fit is not shown as a figure: the large figure is that of the best-determined vehicle (the truck, 56 km/h (51–57)) and the motorcycle carries its range and, if the rider was thrown, the Searle bound (`apps/web/src/lib/reconstruccion-lab.ts`, `protagonista`).
- **The range.** It contained the true speed fewer times than expected in the coverage test (above). That test measures the uncertainty within the model, not its resemblance to a real crash.
- **Performance.** On the 8 GB laptop, the pileup at medium level stays at 56 to 60 fps.
- **Access.** `/cesvi` is public and there are no accounts; when investigators use their own cases, authentication will be needed. The hourly reading limit is per IP address.
- **Spending cap.** A reading with Claude is refused when what remains of the daily cap does not cover its reservation, even if its real cost is lower ([`reserva_tope.json`](eval/results/reserva_tope.json)).

## Next steps

1. The recorded rereadings and the corpus prompt (they spend API credit).
2. The second round with people and its three most frequent problems.

## Awards

**1st place at Expo Ingenierías, Tec de Monterrey, Toluca Campus** (December 2026), in two categories:

- Digital prototype development.
- Entrepreneurship.

**Alberto**, project collaborator: took part with 195 commits in the original repository, whose history was not carried over to this one.

## License and attribution

- **Code:** MIT (`LICENSE`).
- **CESVI reports:** free to use for this project, as provided by CESVI México.
- **OpenStreetMap:** © OpenStreetMap contributors, ODbL.
- **NHTSA:** public data from the US government; NHTSA is cited.
- **Assets:** see [`assets/ASSETS.md`](assets/ASSETS.md).
