// Champs communs à la demande du visiteur et à la fiche de l'atelier.
function AppointmentFields({ values, onChange, children }) {
  return (
    <>
      <label className="field">
        <span>Nom</span>
        <input
          type="text"
          name="customer_name"
          value={values.customer_name}
          onChange={onChange}
          autoComplete="name"
          required
        />
      </label>

      <label className="field">
        <span>Téléphone</span>
        <input
          type="tel"
          name="customer_phone"
          value={values.customer_phone}
          onChange={onChange}
          autoComplete="tel"
          required
        />
      </label>

      <label className="field">
        <span>E-mail</span>
        <input
          type="email"
          name="customer_email"
          value={values.customer_email}
          onChange={onChange}
          autoComplete="email"
          required
        />
      </label>

      {children}

      <label className="field form-wide">
        <span>Objet</span>
        <input
          type="text"
          name="title"
          value={values.title}
          onChange={onChange}
          required
        />
      </label>

      <label className="field form-wide">
        <span>Machine et problème</span>
        <textarea
          name="notes"
          value={values.notes}
          onChange={onChange}
          rows="4"
        />
      </label>
    </>
  )
}

export default AppointmentFields
