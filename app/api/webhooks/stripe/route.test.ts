import { beforeEach, describe, expect, it, vi } from "vitest";

// La vérification de signature est la VRAIE (SDK Stripe, aucun appel réseau) ;
// seuls le traitement, le secret et la création du client sont remplacés.
const SECRET = "whsec_secret_de_test";

const { traiter, client } = vi.hoisted(() => ({ traiter: vi.fn(), client: { valeur: null as unknown } }));

vi.mock("@/lib/services/webhook", () => ({ traiterEvenementStripe: traiter }));
vi.mock("@/lib/env", () => ({ envStripe: () => ({ STRIPE_WEBHOOK_SECRET: SECRET }) }));
vi.mock("@/lib/stripe", () => ({ stripe: () => client.valeur }));

import Stripe from "stripe";
import { POST } from "./route";

const vraiClient = new Stripe("sk_test_factice");
client.valeur = vraiClient;

const corps = JSON.stringify({ id: "evt_test_1", object: "event", type: "checkout.session.completed", data: { object: {} } });

function requete(texte: string, signature?: string) {
  return new Request("http://localhost:3000/api/webhooks/stripe", {
    method: "POST",
    body: texte,
    headers: signature ? { "stripe-signature": signature } : {},
  });
}

function signer(texte: string, secret = SECRET) {
  return vraiClient.webhooks.generateTestHeaderString({ payload: texte, secret });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  traiter.mockResolvedValue("traite");
});

describe("POST /api/webhooks/stripe", () => {
  it("sans signature -> 400, rien n'est traité (UC-08 9a)", async () => {
    const reponse = await POST(requete(corps));
    expect(reponse.status).toBe(400);
    expect(traiter).not.toHaveBeenCalled();
  });

  it("signature faite avec un autre secret -> 400, rien n'est traité", async () => {
    const reponse = await POST(requete(corps, signer(corps, "whsec_mauvais_secret")));
    expect(reponse.status).toBe(400);
    expect(traiter).not.toHaveBeenCalled();
  });

  it("corps modifié après la signature -> 400 (montant falsifié, par exemple)", async () => {
    const signature = signer(corps);
    const falsifie = corps.replace("evt_test_1", "evt_test_2");
    const reponse = await POST(requete(falsifie, signature));
    expect(reponse.status).toBe(400);
    expect(traiter).not.toHaveBeenCalled();
  });

  it("signature valide -> l'événement est traité, 200", async () => {
    const reponse = await POST(requete(corps, signer(corps)));
    expect(reponse.status).toBe(200);
    expect(traiter).toHaveBeenCalledOnce();
    expect(traiter.mock.calls[0][0]).toMatchObject({ id: "evt_test_1", type: "checkout.session.completed" });
  });

  it("événement déjà traité -> 200 (Stripe ne doit pas le renvoyer)", async () => {
    traiter.mockResolvedValue("deja-traite");
    const reponse = await POST(requete(corps, signer(corps)));
    expect(reponse.status).toBe(200);
    expect(await reponse.json()).toEqual({ recu: true, resultat: "deja-traite" });
  });

  it("erreur pendant le traitement -> 500 (Stripe renverra l'événement)", async () => {
    traiter.mockRejectedValue(new Error("base indisponible"));
    const reponse = await POST(requete(corps, signer(corps)));
    expect(reponse.status).toBe(500);
  });
});
