import type { ApiError } from "./errors";

const SESSION_EXPIRED = "Votre session a expiré. Reconnectez-vous.";

const MESSAGES: Record<string, string> = {
  invalid_credentials: "Adresse email ou mot de passe incorrect.",
  too_many_attempts: "Trop de tentatives de connexion. Réessayez dans une minute.",
  email_already_used: "Cette adresse email est déjà utilisée.",
  validation_failed: "Certains champs sont invalides.",
  authentication_required: SESSION_EXPIRED,
  invalid_token: SESSION_EXPIRED,
  token_expired: SESSION_EXPIRED,
  access_denied: "Vous n’avez pas accès à cette page.",
  not_found: "La ressource demandée est introuvable.",
  session_not_found: "Cette session n’existe pas ou plus.",
  session_started: "Cette session a déjà commencé.",
  session_full: "Cette session est complète.",
  already_reserved: "Vous avez déjà réservé cette session.",
  reservation_not_found: "Cette réservation a déjà été annulée.",
  session_has_reservations: "Cette session a des réservations : elle ne peut pas être supprimée.",
  capacity_below_reserved: "Le nombre de places ne peut pas être inférieur au nombre de réservations.",
  too_busy: "Beaucoup de demandes arrivent en même temps. Réessayez dans un instant.",
  backend_unavailable: "Le service est momentanément indisponible. Réessayez dans quelques instants.",
  backend_timeout: "Le service met trop de temps à répondre. Réessayez dans quelques instants.",
  network_error: "Impossible de joindre le serveur. Vérifiez votre connexion internet.",
  timeout: "Le serveur met trop de temps à répondre. Réessayez.",
};

/** French message to show for an API error */
export function errorMessage(error: Pick<ApiError, "code">): string {
  return MESSAGES[error.code] ?? "Une erreur inattendue est survenue. Réessayez.";
}
