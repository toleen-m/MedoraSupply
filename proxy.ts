
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

// Pages réservées aux utilisateurs connectés (RM-01). Les pages vérifient aussi avec exigerUtilisateur().
const estRouteProtegee = createRouteMatcher(['/panier(.*)', '/commandes(.*)', '/paiement(.*)', '/admin(.*)']);

export default clerkMiddleware(async (auth, req) => {
  if (estRouteProtegee(req)) await auth.protect();
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for Clerk's auto-proxy path
    '/__clerk/:path*',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
