import { useEffect } from "react"

export function useDocumentTitle(title, description) {
  useEffect(() => {
    const previousTitle = document.title
    document.title = title

    let metaDesc = null
    let previousDesc = null
    if (description) {
      metaDesc = document.querySelector('meta[name="description"]')
      if (metaDesc) {
        previousDesc = metaDesc.getAttribute("content")
        metaDesc.setAttribute("content", description)
      }
    }

    return () => {
      document.title = previousTitle
      if (metaDesc && previousDesc !== null) {
        metaDesc.setAttribute("content", previousDesc)
      }
    }
  }, [title, description])
}
