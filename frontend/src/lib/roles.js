// Seul app_metadata fait foi : l'utilisateur peut modifier user_metadata.
export function isAdminUser(user) {
  return user?.app_metadata?.is_admin === true
}
