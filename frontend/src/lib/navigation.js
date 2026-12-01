// Liens internes : vrai href, navigation sans rechargement.
export function createGoTo(onNavigate) {
  return (href) => (event) => {
    event.preventDefault()
    onNavigate(href)
  }
}
