import { useState } from 'react'

export function useFormValues(initialValues) {
  const [values, setValues] = useState(initialValues)

  const updateField = (event) => {
    const { checked, name, type, value } = event.target
    setValues((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  return [values, updateField, setValues]
}
