# Tests de langue

[![CI](https://github.com/aymanqabbal/test/actions/workflows/ci.yml/badge.svg)](https://github.com/aymanqabbal/test/actions/workflows/ci.yml)

Application web de réservation de sessions de tests de langue.
Un candidat crée son compte, parcourt les sessions à venir (langue, date, heure, lieu, places restantes),
réserve une place, retrouve ses réservations et les annule. Un administrateur gère les sessions et voit qui
a réservé.

Version en ligne : https://aymn.fyi .
Comptes de démo en ligne :
- Administrateur : admin@example.com / 8kDOXpW8imK3EAMd
- Candidat : user@example.com / FBwHZrG65YsYOQbN

- **Backend** : API REST Symfony 7.4 (PHP 8.4, FrankenPHP), authentification JWT, MongoDB 8.
- **Frontend** : Next.js 16 et React 19, en français et responsive. Le serveur Next.js sert aussi de BFF :
  le JWT reste dans un cookie httpOnly, le JavaScript du navigateur ne le voit jamais.
- **Tout tourne dans Docker** : il suffit de Docker pour lancer l'application et toutes les suites de tests.

## Sommaire

- [Démarrage rapide](#démarrage-rapide)
- [Exigences du sujet et implémentation](#exigences-du-sujet-et-implémentation)
- [Stack technique](#stack-technique)
- [Architecture](#architecture)
- [API](#api)
- [Règles métier](#règles-métier)
- [Sécurité](#sécurité)
- [Tests et qualité](#tests-et-qualité)
- [Développement](#développement)
- [Arborescence](#arborescence)
- [Choix techniques et compromis](#choix-techniques-et-compromis)
- [Pistes d'amélioration](#pistes-damélioration)
- [Dépannage](#dépannage)

## Démarrage rapide

Prérequis : Docker et Docker Compose v2 ou plus récent. Les ports 3000 et 8000 doivent être libres
(voir [Dépannage](#dépannage) pour les changer).

```bash
git clone https://github.com/aymanqabbal/test.git && cd test
```

```bash
docker compose up --build --wait
```

```bash
docker compose logs backend | grep example.com
```

La deuxième commande construit les images de production, démarre MongoDB, l'API et le frontend, puis rend
la main quand les trois services sont sains (compter quelques minutes au premier lancement). Au premier
démarrage, l'API crée les index MongoDB et des données de démo : 2 comptes, 38 autres candidats,
60 sessions dans 8 centres d'examen (Londres, Paris, Berlin, Madrid, Rome, Lisbonne, Amsterdam, Dubaï)
et leurs réservations. Les dates sont relatives au jour du lancement, la démo ne se périme donc pas.

La troisième commande affiche les mots de passe des comptes de démo :

| Compte | Email | Rôle |
|---|---|---|
| Admin | `admin@example.com` | `ROLE_ADMIN` : réserve comme tout le monde, et gère les sessions |
| Utilisateur | `user@example.com` | `ROLE_USER` : a déjà quelques réservations, dont une dans une session complète |

Les mots de passe ne sont écrits nulle part dans le dépôt : ils sont générés au premier démarrage et
affichés une seule fois dans les logs du backend. Pour les choisir, copiez `.env.example` en `.env`,
décommentez et renseignez `DEMO_ADMIN_PASSWORD` et `DEMO_USER_PASSWORD` avant le premier lancement.

Ensuite :

- application : http://localhost:3000
- API (appelable directement avec un jeton) : http://localhost:8000/api/health

Pour tout arrêter : `docker compose down` (ajouter `-v` pour supprimer aussi les données).

Toutes les variables de `docker-compose.yml` ont une valeur par défaut, aucun fichier `.env` n'est
nécessaire. [.env.example](.env.example) les liste : ports, identifiants MongoDB, secrets, données de démo,
cookie `Secure`.

## Exigences du sujet et implémentation

Chaque ligne du sujet, avec l'endroit où elle est réalisée et les tests qui la vérifient. Les classes
`…Test` sont dans `backend/tests/` (PHPUnit), les fichiers `*.test.ts(x)` à côté du code qu'ils testent
(Jest) et les scénarios `*.spec.ts` dans `frontend/e2e/` (Playwright).

### Frontend (Next.js / React)

| Exigence | Implémentation | Tests |
|---|---|---|
| Interface responsive | Tailwind CSS 4 et composants shadcn/ui, mise en page pensée d'abord pour le mobile ; [ReservationsBoard.tsx](frontend/src/features/reservations/ReservationsBoard.tsx) passe d'une colonne à deux | Scénarios Playwright joués sur un projet ordinateur et un projet mobile (Pixel 7) : [playwright.config.ts](frontend/playwright.config.ts) |
| Page de connexion, authentification JWT | [login/page.tsx](frontend/src/app/(auth)/login/page.tsx), [LoginForm.tsx](frontend/src/features/auth/LoginForm.tsx), route BFF [api/auth/login/route.ts](frontend/src/app/api/auth/login/route.ts) qui place le JWT dans un cookie httpOnly | `LoginForm.test.tsx`, `api/auth/login/route.test.ts`, backend `LoginTest`, e2e `user.spec.ts` |
| Redirection vers la gestion des réservations après connexion | `/reservations` par défaut, ou la page demandée avant la connexion (`?next=`, filtré par [safe-redirect.ts](frontend/src/lib/utils/safe-redirect.ts)) | `LoginForm.test.tsx` (« signs the user in and opens the requested page »), `proxy.test.ts` |
| Affichage des informations personnelles (nom, email) | [account/page.tsx](frontend/src/app/(app)/account/page.tsx), [AccountSummary.tsx](frontend/src/features/account/AccountSummary.tsx), `GET /api/me` | `AccountSummary.test.tsx`, backend `AccessControlTest::testReturnsTheAuthenticatedUser` |
| Modification du nom et de l'email | [ProfileForm.tsx](frontend/src/features/account/ProfileForm.tsx), `PATCH /api/me` | `ProfileForm.test.tsx`, backend `UpdateProfileTest`, e2e `user.spec.ts` |
| Liste des sessions disponibles (langue, date, heure, lieu) | [SessionBrowser.tsx](frontend/src/features/sessions/SessionBrowser.tsx), [SessionCard.tsx](frontend/src/features/sessions/SessionCard.tsx), `GET /api/sessions` ; filtres par langue, dates et places libres | `SessionBrowser.test.tsx`, backend `ListSessionsTest` |
| Réservation d'une session disponible | [BookingButton.tsx](frontend/src/features/sessions/BookingButton.tsx), `POST /api/reservations` | `ReservationsBoard.test.tsx`, backend `BookSessionTest`, e2e `user.spec.ts` |
| Liste des réservations de l'utilisateur | [MyReservations.tsx](frontend/src/features/reservations/MyReservations.tsx), `GET /api/me/reservations` | `ReservationsBoard.test.tsx`, backend `MyReservationsTest` |
| Annulation d'une réservation | [CancelReservationDialog.tsx](frontend/src/features/reservations/CancelReservationDialog.tsx) (avec confirmation), `DELETE /api/reservations/{id}` | `ReservationsBoard.test.tsx`, backend `MyReservationsTest::testCancellingFreesTheSeat`, e2e `user.spec.ts` |
| Axios ou Fetch pour tous les appels à l'API | Axios partout : [lib/api/http.ts](frontend/src/lib/api/http.ts) dans le navigateur, [lib/server/backend.ts](frontend/src/lib/server/backend.ts) côté serveur ; un module typé par ressource dans [lib/api/endpoints/](frontend/src/lib/api/endpoints) | `http.test.ts`, `backend-proxy.test.ts` |
| Pagination de la liste des sessions | [Pagination.tsx](frontend/src/components/ui/Pagination.tsx) ; page et filtres dans l'URL ([filters.ts](frontend/src/features/sessions/filters.ts)) | `Pagination.test.tsx`, `SessionBrowser.test.tsx`, `filters.test.ts` |

### Backend (Symfony)

| Exigence | Implémentation | Tests |
|---|---|---|
| Enregistrement et connexion avec JWT | [AuthController.php](backend/src/Controller/AuthController.php) (`POST /api/auth/register`), `json_login` et LexikJWTAuthenticationBundle (`POST /api/auth/login`), [security.yaml](backend/config/packages/security.yaml) | `RegistrationTest`, `LoginTest`, `LogoutTest` |
| Middleware de protection des routes | Pare-feu `api` (JWT sans état) et `access_control` dans [security.yaml](backend/config/packages/security.yaml) ; côté Next.js, [proxy.ts](frontend/src/proxy.ts) et les layouts protègent les pages | `AccessControlTest`, frontend `proxy.test.ts`, `admin/layout.test.tsx` |
| Utilisateurs : enregistrement et mise à jour (nom, email) | [UserService.php](backend/src/Service/UserService.php), [MeController.php](backend/src/Controller/MeController.php) | `RegistrationTest`, `UpdateProfileTest` |
| CRUD des sessions (langue, date, heure, lieu, nombre de places) | [AdminSessionController.php](backend/src/Controller/AdminSessionController.php) (écriture, réservé aux admins), [TestSessionController.php](backend/src/Controller/TestSessionController.php) (lecture) | `SessionManagementTest`, `ShowSessionTest`, frontend `SessionForm.test.tsx`, `AdminSessionList.test.tsx`, e2e `admin.spec.ts` |
| Pagination de la liste des sessions | [SessionListQuery.php](backend/src/Dto/Request/SessionListQuery.php), [Pagination.php](backend/src/Dto/Response/Pagination.php), [TestSessionRepository.php](backend/src/Repository/TestSessionRepository.php) | `ListSessionsTest::testPaginates` |
| Réserver une session s'il reste des places | [ReservationService.php](backend/src/Service/ReservationService.php) : la réservation et `TestSessionRepository::claimSeat()` dans une même transaction ([MongoTransaction.php](backend/src/Repository/MongoTransaction.php)) | `BookSessionTest::testCannotBookAFullSession`, `BookingRaceTest::testFiftyUsersRaceForFiveSeats` |
| Consulter et annuler ses propres réservations | [ReservationController.php](backend/src/Controller/ReservationController.php), [ReservationVoter.php](backend/src/Security/Voter/ReservationVoter.php) | `MyReservationsTest::testListsOnlyMyReservationsEarliestSessionFirst`, `testOnlyTheOwnerOrAnAdminCanCancel`, `testACancellationThatFailsHalfwayChangesNothing` |
| Une seule réservation par utilisateur et par session | Index unique `{user_id, session_id}` sur [Reservation.php](backend/src/Document/Reservation.php), plus une vérification préalable | `BookSessionTest::testCannotBookTheSameSessionTwice`, `testRollsTheSeatBackWhenTheUniqueIndexRefusesADuplicate`, `BookingRaceTest::testOneUserBookingTenTimesAtOnceGetsOneSeat` |
| Validation des données avec les outils Symfony | DTO de [src/Dto/Request/](backend/src/Dto/Request) avec attributs `Assert`, `#[MapRequestPayload]` et `#[MapQueryString]`, contrainte [ValidSessionSchedule](backend/src/Validator/ValidSessionSchedule.php) | `RegistrationTest::testRejectsInvalidData`, `SessionManagementTest::testRejectsInvalidInput`, `ListSessionsTest::testRejectsInvalidQueries` |

### Base de données (MongoDB)

| Exigence | Implémentation | Tests |
|---|---|---|
| Collection utilisateurs (id, nom, email, mot de passe hashé) | `users` : [User.php](backend/src/Document/User.php), index unique sur l'email | `UserTest`, `RegistrationTest` |
| Collection sessions (id, langue, date, heure, lieu, nombre de places) | `sessions` : [TestSession.php](backend/src/Document/TestSession.php), avec en plus le fuseau horaire, l'instant UTC et le compteur de places prises | `ListSessionsTest`, `SessionScheduleTest` |
| Collection réservations (id, session_id, user_id, date de réservation) | `reservations` : [Reservation.php](backend/src/Document/Reservation.php), champs `session_id`, `user_id`, `reservedAt` | `BookSessionTest`, `MyReservationsTest` |

### Livrables

| Exigence | Implémentation |
|---|---|
| Un répertoire frontend et un répertoire backend | [frontend/](frontend) et [backend/](backend) |
| Fichiers `.env` pour la configuration (MongoDB, secret JWT…) | [.env.example](.env.example) à la racine (variables de Compose), [backend/.env](backend/.env) et [backend/.env.test](backend/.env.test) ; côté frontend, `BACKEND_URL` et `COOKIE_SECURE` validés au démarrage par [env.ts](frontend/src/lib/server/env.ts), `REVERSE_PROXY_COUNT` par [real-client-ip.mjs](frontend/docker/real-client-ip.mjs) |
| Tests PHPUnit (backend) et Jest (frontend) | [backend/tests/](backend/tests) et `frontend/src/**/*.test.ts(x)` (plus `frontend/docker/` pour le préchargement), voir [Tests et qualité](#tests-et-qualité) |
| `docker-compose.yml` | [docker-compose.yml](docker-compose.yml) (pile de production), [docker-compose.dev.yml](docker-compose.dev.yml) (surcouche de développement) |
| README d'installation et d'exécution | Ce fichier |
| Dépôt GitHub | Ce dépôt, avec une intégration continue GitHub Actions ([ci.yml](.github/workflows/ci.yml)) |

## Stack technique

| Couche | Technologie | Version |
|---|---|---|
| Base de données | MongoDB, en replica set à un membre | 8.0 (image `mongo:8.0`) |
| Serveur PHP | FrankenPHP (Caddy) | 1, image `dunglas/frankenphp:1-php8.4` |
| Langage backend | PHP | 8.4 |
| Framework backend | Symfony (LTS) | 7.4 |
| ODM | Doctrine MongoDB ODM et son bundle | 2.17 et 5.6 |
| JWT | LexikJWTAuthenticationBundle (lcobucci/jwt) | 3.2 (5.7) |
| Tests et qualité backend | PHPUnit, PHPStan (niveau 8), PHP-CS-Fixer (`@Symfony`) | 13.5, 2.4, 3.95 |
| Runtime frontend | Node.js LTS | 24 (image `node:24-alpine`) |
| Framework frontend | Next.js (App Router, sortie `standalone`) et React | 16.5 et 19.3 |
| Langage frontend | TypeScript (`strict`) | 5.9 |
| Interface | Tailwind CSS, shadcn/ui (Radix UI), lucide-react | 4.3, Radix 1.8 |
| Données et formulaires | axios, React Hook Form, Zod | 1.22, 7.93, 4.6 |
| Tests frontend | Jest, Testing Library, axios-mock-adapter | 30.5, 16.3, 2.1 |
| Tests de bout en bout | Playwright (image `mcr.microsoft.com/playwright`) | 1.66 |
| Qualité frontend | ESLint, Prettier | 10, 3.10 |

Les versions sont celles des fichiers de verrouillage (`composer.lock`, `package-lock.json`).

## Architecture

Trois services Docker : le frontend Next.js (port 3000), l'API Symfony (port 8000) et MongoDB.

- **Le navigateur ne parle qu'à Next.js.** Les routes `/api/auth/*` de Next.js appellent l'API, placent le
  JWT dans le cookie httpOnly `auth_token` et ne renvoient que l'utilisateur. Toute autre requête `/api/*`
  passe par un proxy qui lit le cookie et transmet la requête à Symfony avec `Authorization: Bearer`.
- **Symfony reste une API REST classique**, sans état, authentifiée par jeton Bearer. Elle peut être
  appelée directement (curl, application mobile) sur le port 8000.
- **MongoDB tourne en replica set à un seul membre**, ce qu'exigent les transactions ; son healthcheck
  l'initialise au premier démarrage. Il n'est pas exposé par la pile de production ; la pile de
  développement le publie sur `127.0.0.1:27017` pour Compass ou mongosh (ajouter `directConnection=true` à
  l'URI).
- Couches du backend : contrôleurs fins, DTO validés, services métier, dépôts. Les erreurs sortent toutes au
  format `application/problem+json` (RFC 9457) avec un `code` stable que le frontend traduit en français.

### Modèle de données

| Collection | Champs | Index |
|---|---|---|
| `users` | `_id`, `name`, `email` (sans espaces, en minuscules), `password` (hash), `roles`, `createdAt`, `updatedAt` | unique `{email}` |
| `sessions` | `_id`, `language`, `date` et `time` (locaux au centre), `timezone` (IANA), `startsAt` (instant UTC), `location`, `capacity`, `reservedCount`, `createdAt`, `updatedAt` | `{date, time, startsAt, _id}`, `{language, date, time}` |
| `reservations` | `_id`, `session_id`, `user_id`, `reservedAt` | unique `{user_id, session_id}`, `{session_id, reservedAt}` |

Les index sont créés au démarrage du conteneur backend (`doctrine:mongodb:schema:update`) et avant chaque
test fonctionnel.

## API

Toutes les routes sont sous `/api`, en JSON. Les identifiants de chemin doivent être des ObjectId
(24 caractères hexadécimaux) : un identifiant mal formé donne un 404 sans interroger MongoDB.

Documentation complète sur [SwaggerHub](https://app.swaggerhub.com/apis/AYMANQABBALDEV/test/1.0.0).

| Méthode | Chemin | Accès | Rôle et réponses |
|---|---|---|---|
| `GET` | `/api/health` | public | Ping MongoDB : 200 `{"status":"ok","mongo":"ok"}`, ou 503 si MongoDB ne répond pas ou ne tourne pas en replica set. Sert au healthcheck Docker |
| `POST` | `/api/auth/register` | public | `{name, email, password}`. 201 avec l'utilisateur ; 409 `email_already_used` ; 422 |
| `POST` | `/api/auth/login` | public | `{email, password}`. 200 `{token, expiresIn, user}` ; 401 `invalid_credentials` ; 429 `too_many_attempts` (en-tête `Retry-After`) |
| `POST` | `/api/auth/logout` | connecté | Révoque le jeton utilisé (liste de blocage jusqu'à son expiration). 204 |
| `GET` | `/api/me` | connecté | L'utilisateur courant `{id, name, email, roles, createdAt}` |
| `PATCH` | `/api/me` | connecté | `{name?, email?}`, au moins un des deux. 200 ; 409 `email_already_used` ; 422 |
| `GET` | `/api/me/reservations` | connecté | `{items}` : mes réservations, passées comprises, par date de session, chacune avec sa session et `canCancel` |
| `GET` | `/api/sessions` | connecté | Sessions à venir, paginées : `?page=1&limit=10&language=fr&from=2027-01-01&to=2027-01-31&available=1`. Réponse `{items, pagination: {page, limit, totalItems, totalPages}}` |
| `GET` | `/api/sessions/{id}` | connecté | Une session. 404 `session_not_found` |
| `POST` | `/api/reservations` | connecté | `{sessionId}`. 201 ; 404 `session_not_found` ; 409 `session_full`, `already_reserved` ou `session_started` ; 422 |
| `DELETE` | `/api/reservations/{id}` | propriétaire ou admin | 204 ; 403 `access_denied` ; 404 `reservation_not_found` ; 409 `session_started` |
| `GET` | `/api/admin/sessions` | admin | `?period=upcoming\|past&page=&limit=&language=&from=&to=`. Les sessions passées vont de la plus récente à la plus ancienne |
| `POST` | `/api/admin/sessions` | admin | `{language, date, time, timezone, location, capacity}`. 201 avec un en-tête `Location` ; 422 |
| `PUT` | `/api/admin/sessions/{id}` | admin | Mêmes champs. 200 ; 404 ; 409 `capacity_below_reserved` ou `session_started` ; 422 |
| `DELETE` | `/api/admin/sessions/{id}` | admin | 204 ; 404 ; 409 `session_has_reservations` |
| `GET` | `/api/admin/sessions/{id}/reservations` | admin | `{items}` : qui a réservé, dans l'ordre des réservations |

Chaque session renvoyée contient `id`, `language`, `date`, `time`, `timezone`, `startsAt`, `location`,
`capacity`, `seatsLeft`, `isFull`, `bookedByMe` et `myReservationId`. `date` et `time` sont l'heure locale
du centre d'examen, `startsAt` le même instant en UTC.

Les erreurs suivent la RFC 9457, avec un `code` stable en plus. Les erreurs de validation (422) listent les
champs refusés, ici une session créée à 02:30 le jour du passage à l'heure d'été :

```json
{
  "type": "about:blank",
  "title": "Unprocessable Content",
  "status": 422,
  "code": "validation_failed",
  "detail": "The request contains invalid data.",
  "violations": [
    {
      "propertyPath": "time",
      "message": "This time does not exist on that day in this timezone (daylight saving time change).",
      "code": "nonexistent_local_time"
    }
  ]
}
```

Autres codes : 401 `authentication_required`, `invalid_token` ou `token_expired` ; 400 `bad_request`
(JSON invalide) ; 415 `unsupported_media_type` ; 405 `method_not_allowed` ; 503 `too_busy` (réservation ou
annulation encore en conflit avec d'autres au bout de 5 secondes) ; 500 `internal_error`, sans détail
interne hors mode debug. Le BFF ajoute 403 `cross_site_request`, 502 `backend_unavailable` et
504 `backend_timeout`.

Essai direct avec curl (`jq` sert à extraire le jeton) :

```bash
TOKEN=$(curl -s localhost:8000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"user@example.com","password":"<mot de passe de la démo>"}' | jq -r .token)
curl -s 'localhost:8000/api/sessions?limit=2&language=fr' -H "Authorization: Bearer $TOKEN"
```

## Règles métier

**Comptes**
- L'inscription crée toujours un simple utilisateur (`ROLE_USER`). Un champ `roles` envoyé à l'inscription
  ou à `PATCH /api/me` est ignoré : seuls les champs des DTO sont lus.
- On ne devient administrateur que par la commande `app:user:promote <email>` (ou par la démo).
- Les emails sont comparés sans tenir compte de la casse ni des espaces autour : ils sont normalisés
  (espaces retirés, minuscules) à l'inscription, à la connexion et à la modification du profil, et un index
  unique garantit qu'un email n'appartient qu'à un compte.
- Nom : 2 à 100 caractères. Email : 180 caractères au plus. Mot de passe : 8 à 4096 caractères.
- Changer d'email ne déconnecte pas : le jeton identifie l'utilisateur par son id, pas par son email.

**Sessions**
- Une session a une langue (`en`, `fr`, `de`, `es`, `it`, `pt`, `nl`, `ar`), une date et une heure locales,
  le fuseau horaire IANA du centre d'examen, un lieu (255 caractères au plus) et une capacité de 1 à 500 places.
- Les utilisateurs ne voient que les sessions qui n'ont pas commencé, triées par date et heure locales.
  Filtres : langue, intervalle de dates (dates locales du centre), sessions avec des places libres.
- Pagination : `limit` de 1 à 50 (10 par défaut). Une page au-delà de la dernière n'est pas une erreur :
  elle est vide, et `pagination.totalPages` indique la dernière.
- Une heure qui n'existe pas à cause du passage à l'heure d'été (02:30 le dernier dimanche de mars à Paris)
  est refusée (422 `nonexistent_local_time`), tout comme une session dans le passé (`session_in_the_past`).
- Une session commencée n'est plus modifiable. Sa capacité ne peut pas descendre sous le nombre de
  réservations, et une session réservée ne peut pas être supprimée (409).

**Réservations**
- On ne réserve que si la session n'a pas commencé et qu'il reste une place, une seule fois par session,
  même avec plusieurs requêtes simultanées.
- On n'annule que ses propres réservations (un administrateur peut annuler celles des autres), et seulement
  avant le début de la session.
- Annuler supprime la réservation et libère la place : on peut ensuite réserver à nouveau.

**Requêtes simultanées**

Réserver et annuler modifient deux documents : la réservation et le compteur `reservedCount` de la session.
Les deux écritures passent par une transaction MongoDB
([MongoTransaction.php](backend/src/Repository/MongoTransaction.php)) : elles réussissent ensemble ou pas
du tout, et le compteur reste égal au nombre de réservations même si une requête échoue en route.
- Réserver écrit la réservation, puis prend la place par une mise à jour conditionnelle de la session :
  filtre « pas commencée et `reservedCount < capacity` », puis `$inc` de 1. S'il ne reste plus de place, la
  transaction est annulée et la requête reçoit 409 `session_full`.
- Pour la dernière place, deux transactions modifient la même session : MongoDB en refuse une (conflit
  d'écriture), qui est relancée. Son filtre ne correspond plus, elle reçoit 409 `session_full`.
- Si le même utilisateur réserve deux fois au même moment, l'index unique `{user_id, session_id}` refuse la
  seconde réservation : sa transaction est annulée, aucune place n'est prise, et elle reçoit 409
  `already_reserved`.
- Annuler supprime la réservation et rend la place dans la même transaction. Seule la requête qui a
  réellement supprimé la réservation rend la place : dix annulations simultanées ne libèrent qu'une place.
- Une transaction en conflit est relancée après une courte pause aléatoire ; au bout de 5 secondes, la
  requête reçoit 503 `too_busy`. La réservation est écrite avant la place pour bloquer la session, que
  toutes les réservations modifient, le moins longtemps possible.
- L'administration suit le même principe : une modification ne passe que si `reservedCount` ne dépasse pas
  la nouvelle capacité, une suppression que si `reservedCount` vaut 0. Le filtre lit le compteur au moment
  même de l'écriture.

## Sécurité

**Authentification**
- JWT HS256 signé avec `JWT_SECRET`, valable 1 heure (`JWT_TTL`). Le claim `sub` contient l'id de
  l'utilisateur, jamais une donnée modifiable. À chaque requête, l'utilisateur est rechargé depuis MongoDB :
  ses rôles actuels font foi, pas ceux écrits dans le jeton.
- La déconnexion révoque réellement le jeton : son identifiant (`jti`) va dans une liste de blocage jusqu'à
  son expiration.
- Mots de passe hachés par l'algorithme `auto` de Symfony, et re-hachés à la connexion si les paramètres
  changent. Même réponse pour un email inconnu et un mauvais mot de passe.
- Limitation des tentatives de connexion : 5 par minute pour un même email et une même adresse IP (et 25
  échecs par minute depuis une même IP, tous emails confondus), puis 429 avec `Retry-After`. Comme toutes
  les connexions passent par le serveur Next.js, celui-ci transmet l'IP réelle du client dans
  `X-Forwarded-For`. Le préchargement [real-client-ip.mjs](frontend/docker/real-client-ip.mjs) remplace
  l'en-tête envoyé par le navigateur par l'adresse de la connexion ou, derrière un proxy inverse
  (`REVERSE_PROXY_COUNT`), par l'adresse que ce proxy a ajoutée.
  [TrustedProxySubscriber](backend/src/EventSubscriber/TrustedProxySubscriber.php) ne croit cet en-tête que
  s'il vient de l'hôte `frontend` (`TRUSTED_PROXY_HOST`). Un client ne peut donc pas choisir l'IP sur
  laquelle ses essais sont comptés.

**Droits d'accès**
- `access_control` : `/api/health`, `/api/auth/login` et `/api/auth/register` sont publics,
  `/api/admin/*` exige `ROLE_ADMIN`, tout le reste exige un jeton valide. Les contrôleurs admin portent en
  plus `#[IsGranted('ROLE_ADMIN')]`.
- L'annulation passe par un voter : propriétaire de la réservation ou administrateur, sinon 403.
- Côté Next.js, [proxy.ts](frontend/src/proxy.ts) redirige vers `/login` sans session. Il lit le jeton sans
  vérifier sa signature, uniquement pour choisir la page : les layouts appellent ensuite `GET /api/me`, et
  c'est l'API qui décide. Le layout de `/admin` vérifie le rôle dans la réponse de l'API, pas dans le jeton :
  un compte promu depuis sa connexion y accède sans se reconnecter.

**BFF et navigateur**
- Cookie `auth_token` : `HttpOnly`, `SameSite=Lax`, `Path=/`, durée de vie du jeton, `Secure` selon
  `COOKIE_SECURE`. Un script injecté dans la page ne peut pas lire le jeton.
- Défense CSRF en profondeur : les requêtes qui modifient des données sont refusées si `Sec-Fetch-Site`
  (ou à défaut `Origin`) indique un autre site.
- Le proxy n'accepte que des chemins sous `/api/` (pas de `..`, ni de `/` encodé) et ne transmet jamais les
  routes `/api/auth/*` de l'API ni les cookies du navigateur. Un 401 de l'API efface le cookie.
- Le paramètre `?next=` de la page de connexion n'accepte qu'un chemin du site (pas de redirection
  ouverte vers `//autre-site`).
- En-têtes `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`,
  `Permissions-Policy` ; pas d'en-tête `X-Powered-By`.

**Données et infrastructure**
- Les requêtes sont désérialisées dans des DTO typés : pas d'injection d'opérateurs MongoDB ni
  d'affectation de champs non prévus.
- Erreurs au format problem+json, sans trace ni message interne en production.
- L'image frontend de production tourne avec un utilisateur non privilégié et ne contient que le serveur
  `standalone`. L'image backend est construite sans dépendances de développement.
- **Secrets** : `JWT_SECRET` a une valeur de développement dans `backend/.env` ; `APP_SECRET` n'en a une
  qu'en développement (`backend/.env.dev`). Pour tout autre usage qu'une démo locale, définissez-les dans
  `.env` (par exemple `openssl rand -hex 32`), servez l'application en HTTPS et mettez `COOKIE_SECURE=true`.
- **Derrière un proxy inverse** (Caddy, nginx, l'équilibreur de charge d'un hébergeur) : mettez
  `REVERSE_PROXY_COUNT=1` et ne laissez que le proxy joindre le frontend (par exemple
  `FRONTEND_PORT=127.0.0.1:3000` pour un proxy sur la même machine). Sans ce réglage, toutes les connexions
  sembleraient venir du proxy : 5 échecs sur un email bloqueraient ce compte pour tout le monde.

## Tests et qualité

`make test`, `make coverage`, `make lint` et `make format` tournent dans les conteneurs de la pile de
développement : lancez-la d'abord avec `make up`.

| Commande | Contenu |
|---|---|
| `make test` | Les deux suites ci-dessous |
| `make test-back` | PHPUnit : tests unitaires, tests des commandes et tests fonctionnels de chaque route (vrai noyau HTTP, vraie base MongoDB de test, vidée avant chaque test). Le groupe `concurrency` en est exclu. Filtrer avec `make test-back c="--filter LoginTest"` |
| `make test-front` | Jest, Testing Library et axios-mock-adapter : composants, hooks, client axios, routes BFF, proxy, garde de routes et choix de l'IP du client. Mode watch : `make test-front c="--watch"` |
| `make coverage` | Les deux suites avec la couverture de code (pcov côté PHP). Jest échoue sous 80 % |
| `make lint` | PHPStan niveau 8, PHP-CS-Fixer, ESLint, les types (`next typegen` puis `tsc --noEmit`) et Prettier, sans rien modifier |
| `make format` | Corrige le style (PHP-CS-Fixer et Prettier) |
| `make concurrency` | Groupe PHPUnit `concurrency` ([BookingRaceTest](backend/tests/Concurrency/BookingRaceTest.php)), en requêtes HTTP parallèles contre une API qui tourne vraiment : 50 utilisateurs pour 5 places (5 réponses 201, 45 `session_full`), un utilisateur qui réserve 10 fois la même session en même temps (1 réponse 201, 9 `already_reserved`), 10 annulations simultanées de la même réservation (1 réponse 204, 9 `reservation_not_found`). À chaque fois, les places comptées égalent les réservations enregistrées |
| `make e2e` | Playwright dans un vrai Chromium, sur un projet ordinateur et un projet mobile (Pixel 7). Un nouvel utilisateur s'inscrit, réserve puis annule une session, constate que l'administration lui est fermée, change de nom et se déconnecte (son jeton ne fonctionne plus) ; un administrateur crée une session, la retrouve dans la liste et la supprime |

`make concurrency` et `make e2e` n'ont pas besoin de `make up` : ils démarrent les images de production
dans un projet Compose jetable (`ets-e2e`, ports 3100 et 8100, avec ses propres données), lancent leurs
vérifications dans un conteneur (services du profil `e2e` de `docker-compose.yml`, que `docker compose up`
ignore), puis suppriment ce projet, que les tests passent ou non. La pile de développement peut continuer à
tourner. En cas d'échec, le rapport Playwright est dans `frontend/playwright-report/`.

**Intégration continue** ([.github/workflows/ci.yml](.github/workflows/ci.yml)), à chaque push et pull request :

| Job | Étapes |
|---|---|
| `backend` | PHP 8.4 et le MongoDB de `docker-compose.yml` (replica set) : PHPStan, PHP-CS-Fixer, PHPUnit avec la couverture |
| `frontend` | Node 24 : ESLint, `next typegen` et `tsc`, Prettier, Jest avec les seuils de couverture, `next build` |
| `e2e` | Après les deux autres : `make concurrency` puis `make e2e` ; rapport Playwright conservé en cas d'échec |

## Développement

`docker compose up` lance les images de production. Pour développer, le [Makefile](Makefile) ajoute
[docker-compose.dev.yml](docker-compose.dev.yml) : code monté en volume, rechargement à chaud, dépendances de
développement, MongoDB publié sur `127.0.0.1:27017`. `make` liste toutes les commandes.

| Commande | Effet |
|---|---|
| `make up` / `make down` / `make restart` | Démarrer (et attendre que tout soit sain), arrêter, redémarrer la pile de développement |
| `make prod` | Démarrer les images de production (ce que fait `docker compose up`) |
| `make logs` | Suivre les logs (`make logs s=backend` pour un service) |
| `make ps` / `make build` | État des conteneurs, reconstruction des images |
| `make sh` | Shell dans le conteneur backend |
| `make console c="debug:router"` | Commande Symfony |
| `make composer c="require foo/bar"` / `make npm c="install foo"` | Composer dans le backend, npm dans le frontend |
| `make mongo` | mongosh sur la base de l'application |
| `make seed` | Ajouter les données de démo si la base n'a aucun compte |
| `make reset` | Tout supprimer et recréer les données de démo (les mots de passe générés sont affichés) |

Commandes Symfony utiles : promouvoir un compte existant en administrateur, recalculer les places prises,
recréer les données de démo. Sans make, `make console c="…"` s'écrit
`docker compose exec backend php bin/console …`.

```bash
make console c="app:user:promote jane@example.com"
```

```bash
make console c="app:sessions:recount"
```

```bash
make console c="app:demo:seed --force"
```

Au premier `make up`, les conteneurs installent les dépendances (`composer install`, `npm ci` dans un
volume) : le démarrage prend quelques minutes de plus. Le frontend réinstalle ses dépendances dès que
`package-lock.json` change.

## Arborescence

| Chemin | Contenu |
|---|---|
| `docker-compose.yml` | Pile de production (mongo, backend, frontend) |
| `docker-compose.dev.yml` | Surcouche de développement (volumes, rechargement à chaud) |
| `.env.example` | Variables de Compose et leurs valeurs par défaut |
| `Makefile` | Raccourcis (`make` pour la liste) |
| `.github/workflows/ci.yml` | Intégration continue (backend, frontend, e2e) |
| `backend/Dockerfile` | FrankenPHP : base, dev (pcov), prod (sans dépendances de dev) |
| `backend/docker/` | Point d'entrée (index, données de démo) et php.ini |
| `backend/config/packages/` | `security.yaml`, `lexik_jwt_authentication.yaml`, `doctrine_mongodb.yaml`… |
| `backend/src/Command/` | `app:demo:seed`, `app:user:promote`, `app:sessions:recount` |
| `backend/src/Controller/` | Auth, Me, TestSession, Reservation, AdminSession, Health |
| `backend/src/Document/` | User, TestSession, Reservation (mapping ODM et index) |
| `backend/src/Dto/Request/` | Entrées validées (corps et query strings) |
| `backend/src/Dto/Response/` | Représentations JSON |
| `backend/src/EventSubscriber/` | Erreurs problem+json, réponses JWT, déconnexion, IP du client |
| `backend/src/Exception/` | Erreurs métier avec leur statut HTTP et leur code |
| `backend/src/Model/` | SessionSchedule (date, heure et fuseau vers UTC) |
| `backend/src/Repository/` | Requêtes, mises à jour atomiques et transactions (`MongoTransaction`) |
| `backend/src/Security/` | Fournisseurs d'utilisateurs (email, id) et ReservationVoter |
| `backend/src/Service/` | UserService, TestSessionService, ReservationService |
| `backend/src/Validator/` | ValidSessionSchedule |
| `backend/tests/` | Unit, Functional, Command, Concurrency, Support |
| `frontend/Dockerfile` | Node 24 : dev, build, prod (standalone, utilisateur non root) |
| `frontend/docker/` | Point d'entrée de dev et `real-client-ip.mjs` |
| `frontend/e2e/` | Scénarios Playwright (`user.spec.ts`, `admin.spec.ts`) |
| `frontend/playwright.config.ts` | Projets ordinateur et mobile |
| `frontend/src/app/(auth)/` | login, register |
| `frontend/src/app/(app)/` | reservations, account, admin/sessions (layouts qui chargent l'utilisateur) |
| `frontend/src/app/api/` | `auth/{login,register,logout}` et `[...path]` (proxy vers l'API) |
| `frontend/src/proxy.ts` | Garde de routes |
| `frontend/src/components/` | layout (en-tête, logo) et ui (shadcn/ui) |
| `frontend/src/features/` | auth, account, sessions, reservations, admin |
| `frontend/src/hooks/useApiQuery.ts` | Chargement avec annulation de la requête précédente |
| `frontend/src/lib/api/` | Client axios, types, endpoints, messages d'erreur en français |
| `frontend/src/lib/server/` | Code serveur uniquement : axios vers l'API, proxy, cookie, CSRF |
| `frontend/src/lib/auth/`, `frontend/src/lib/utils/` | Lecture du jeton, redirection sûre, dates |

## Choix techniques et compromis

- **BFF et cookie httpOnly plutôt que `localStorage`.** Un script injecté ne peut pas voler le jeton, et le
  serveur Next.js connaît la session pour rendre les pages et rediriger. Le prix : un saut réseau de plus et
  une défense CSRF à prévoir (SameSite plus vérification de l'origine). L'API Symfony, elle, reste une API à
  jeton Bearer classique.
- **HS256 plutôt que RS256.** Une seule application émet et vérifie les jetons : un secret partagé suffit.
  Une paire de clés deviendrait utile si d'autres services devaient vérifier les jetons.
- **Pas de refresh token.** Le jeton vit une heure, puis l'utilisateur se reconnecte. C'est simple et la
  révocation à la déconnexion est réelle ; voir les pistes d'amélioration.
- **Date et heure locales, plus l'instant UTC.** Les centres sont dans plusieurs fuseaux (Londres, Paris,
  Dubaï…). On stocke ce que le centre annonce (`date`, `time`, `timezone`), qui sert au tri et aux filtres,
  et l'instant `startsAt` en UTC, qui sert à savoir si une session a commencé.
- **Compteur `reservedCount` dénormalisé, modifié dans la même transaction que la réservation.** La liste
  affiche les places restantes sans compter les réservations, et la transaction garde le compteur juste même
  si une requête échoue en route. Le prix : MongoDB doit tourner en replica set (ici à un seul membre), et
  les transactions en conflit sur une même session sont relancées. L'index unique empêche les doublons ;
  `app:sessions:recount` reconstruit les compteurs au besoin.
- **Annulation par suppression.** Le modèle du sujet n'a pas de statut ; supprimer permet de réserver à
  nouveau sans index partiel. Un historique des annulations demanderait un statut et un index unique partiel.
- **Pagination par offset** (`skip` et `limit`), avec un tri stable grâce à l'id. Suffisant pour quelques
  milliers de sessions ; au-delà, il faudrait une pagination par curseur.
- **axios et un petit hook maison plutôt qu'une bibliothèque de cache de requêtes.** `useApiQuery`
  annule la requête précédente (pas de réponse obsolète affichée quand on change vite de page) et garde les
  données affichées pendant le rechargement.
- **`docker compose up` lance la production.** C'est ce qu'un évaluateur lance en premier : images
  optimisées, pas de dépendances de dev. Le Makefile ajoute la surcouche de développement.
- **Mots de passe de démo générés.** Aucun secret dans le dépôt ; on peut les fixer par variables
  d'environnement.
- **Liste de blocage et limiteur de connexions dans le cache local** (fichiers du conteneur backend). C'est
  suffisant pour une instance ; avec plusieurs instances, il faudrait un stockage partagé comme Redis.

## Pistes d'amélioration

- Temps réel : places restantes mises à jour sans recharger la page, par exemple avec Mercure (intégré à
  FrankenPHP).
- Refresh tokens à rotation, pour des sessions plus longues sans allonger la durée des JWT.
- Emails de confirmation, de rappel la veille et d'annulation.

## Dépannage

- **Un port est déjà utilisé.** Copiez `.env.example` en `.env` et changez `FRONTEND_PORT`,
  `BACKEND_PORT` ou `MONGO_PORT`, puis relancez.
- **La troisième commande n'affiche aucun mot de passe.** Les données de démo ne sont créées que si la base
  n'a aucun compte, et les mots de passe ne sont affichés qu'à ce moment-là. Un volume MongoDB d'un
  lancement précédent existe sans doute (les logs disent « The database already has accounts »), ou le
  conteneur a été recréé depuis. Pour recréer les données et afficher de nouveaux mots de passe :
  `docker compose exec backend php bin/console app:demo:seed --force` (ou `make reset`). Pour repartir de
  zéro : `docker compose down -v`.
- **Choisir les mots de passe de démo.** Renseignez `DEMO_ADMIN_PASSWORD` et `DEMO_USER_PASSWORD` dans
  `.env`, puis `docker compose up -d --wait` (le backend est recréé avec ces variables) et la commande
  `app:demo:seed --force` ci-dessus.
- **`make test` répond « service "backend" is not running ».** Les tests tournent dans la pile de
  développement : lancez `make up` d'abord.
- **`make concurrency` ou `make e2e` échoue au démarrage.** Leur pile jetable a besoin des ports 3100 et
  8100. Le rapport Playwright d'un échec est dans `frontend/playwright-report/index.html`.
- **« Trop de tentatives de connexion ».** Après 5 échecs en une minute pour un même email, attendez une
  minute. Si, derrière un proxy inverse, un compte se bloque pour tout le monde, mettez
  `REVERSE_PROXY_COUNT=1` (voir [.env.example](.env.example)).
- **La connexion échoue sans erreur, le cookie n'est pas enregistré.** Avec `COOKIE_SECURE=true`, le cookie
  n'est envoyé qu'en HTTPS. Gardez `false` sur `http://localhost` (Safari refuse les cookies `Secure` en HTTP).
- **« Votre session a expiré ».** Le jeton dure une heure : reconnectez-vous.
- **Le premier lancement est long.** La construction des images (et, en développement, l'installation des
  dépendances) prend quelques minutes ; `--wait` rend la main quand tout est sain. Pour suivre :
  `docker compose logs -f`.
- **Un service reste « unhealthy ».** `docker compose ps` puis `docker compose logs backend` : le backend
  n'est sain que lorsque MongoDB répond en replica set (`/api/health`). Au premier démarrage, le
  healthcheck de MongoDB initialise le replica set, ce qui prend quelques secondes.
