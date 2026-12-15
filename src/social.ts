/**
 * Central list of social accounts shown in every site footer.
 * Empty on purpose: add an entry only after the owner has confirmed that the
 * account exists and belongs to Luport Games, e.g.
 *   { label: 'YouTube', href: 'https://www.youtube.com/@<confirmed-handle>' }
 * A site can also pass its own list via the `social` prop of Base/Footer.
 */
export interface SocialLink { label: string; href: string }

export const socialLinks: SocialLink[] = [];
