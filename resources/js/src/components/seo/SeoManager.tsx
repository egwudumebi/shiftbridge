import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { applyDocumentSeo, resolveClientSeo } from '@/lib/seo';

/**
 * Keeps document head metadata synchronized on client-side route transitions.
 */
export const SeoManager = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    applyDocumentSeo(resolveClientSeo(pathname, search));
  }, [pathname, search]);

  return null;
};
