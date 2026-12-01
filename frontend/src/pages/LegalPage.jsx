const legalContent = {
  legal: {
    title: 'Mentions légales',
    sections: [
      {
        title: 'Éditeur du site',
        text: [
          'RC services - Mécanicien espaces verts.',
          'Adresse : 3 rue du 1er RCP, 68320 Widensolen.',
          'Téléphone : 06 30 00 78 08.',
          'Email : Rcservices68320@gmail.com.',
          "SIRET, forme juridique, capital social et représentant légal : à compléter avec les informations officielles de l'entreprise.",
        ],
      },
      {
        title: 'Responsable de publication',
        text: [
          'Responsable de publication : RC services.',
        ],
      },
      {
        title: 'Hébergement',
        text: [
          "Hébergeur du site : supabase, vercel.",
        ],
      },
      {
        title: 'Propriété intellectuelle',
        text: [
          'Les textes, images, graphismes, logos et éléments du site sont protégés. Toute reproduction ou réutilisation sans autorisation préalable est interdite, sauf exception prévue par la loi.',
        ],
      },
      {
        title: 'Contact',
        text: [
          'Pour toute question concernant le site, vous pouvez utiliser le formulaire de contact ou écrire à Rcservices68320@gmail.com.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Politique de confidentialité',
    sections: [
      {
        title: 'Données collectées',
        text: [
          'Le site collecte les informations transmises volontairement via le formulaire de contact : nom, téléphone, adresse email, motif et message.',
          'Pour une demande de rendez-vous : nom, téléphone, adresse email, créneau choisi, objet et description de la machine ou du problème.',
        ],
      },
      {
        title: 'Finalité du traitement',
        text: [
          'Ces données servent à répondre à une demande de devis, de renseignement ou de contact, et à gérer les rendez-vous, y compris l’envoi de leur confirmation par email.',
        ],
      },
      {
        title: 'Base légale',
        text: [
          "Le traitement repose sur la demande de l'utilisateur et sur l'intérêt légitime de l'entreprise à répondre aux messages reçus.",
        ],
      },
      {
        title: 'Durée de conservation',
        text: [
          "Les messages et les demandes de rendez-vous sont conservés le temps nécessaire au traitement de la demande, puis archivés ou supprimés selon les obligations applicables à l'entreprise.",
        ],
      },
      {
        title: 'Destinataires',
        text: [
          'Les données sont destinées à RC services. Elles ne sont pas vendues, louées ni transmises à des tiers à des fins commerciales.',
          'Des prestataires techniques les traitent pour faire fonctionner le site : Supabase (base de données), Vercel (hébergement du site), Resend (envoi des emails) et hCaptcha (protection des formulaires contre les robots).',
        ],
      },
      {
        title: 'Droits des personnes',
        text: [
          "Vous pouvez demander l'accès, la rectification, l'effacement ou la limitation du traitement de vos données en écrivant à Rcservices68320@gmail.com.",
          'Vous pouvez également introduire une réclamation auprès de la CNIL.',
        ],
      },
    ],
  },
  cookies: {
    title: 'Gestion des cookies',
    sections: [
      {
        title: 'Cookies utilisés',
        text: [
          "Le site ne dépose pas de cookies publicitaires, de cookies de mesure d'audience ni de traceurs de réseaux sociaux.",
          "Un stockage local peut être utilisé uniquement pour mémoriser que l'information cookies a déjà été affichée.",
        ],
      },
      {
        title: 'Consentement',
        text: [
          "Aucun consentement n'est demandé pour des cookies non essentiels car le site n'en utilise pas actuellement.",
          "Si des traceurs de mesure d'audience, de publicité ou de réseaux sociaux sont ajoutés plus tard, un choix clair sera proposé avant leur dépôt.",
        ],
      },
      {
        title: 'Modifier vos choix',
        text: [
          'Vous pouvez rouvrir la gestion des cookies depuis le lien en bas de page.',
        ],
      },
    ],
  },
}

function LegalPage({ page, onOpenCookieSettings }) {
  const content = legalContent[page] ?? legalContent.legal

  return (
    <div className="section legal">
      <div>
        <h1>{content.title}</h1>
      </div>

      <div>
        {content.sections.map((section) => (
          <article key={section.title}>
            <h2>{section.title}</h2>
            {section.text.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </article>
        ))}

        {page === 'cookies' && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onOpenCookieSettings}
          >
            Ouvrir la gestion des cookies
          </button>
        )}
      </div>
    </div>
  )
}

export default LegalPage
