import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Tailwind CSS 4 compilé par Turbopack (même réglage que la maquette).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css"
      }
    }
  },
  // Création de compte, vérification de l'e-mail et mot de passe oublié se font désormais sur
  // YowAuth (SSO Yowyob) : les anciennes adresses mènent au portail ou à la connexion.
  async redirects() {
    return [
      { source: "/inscription", destination: "/api/auth/sso/start?prompt=create", permanent: false },
      { source: "/inscription/:reste*", destination: "/connexion", permanent: false },
      { source: "/mot-de-passe-oublie", destination: "/connexion", permanent: false },
      { source: "/reinitialisation", destination: "/connexion", permanent: false },
      { source: "/verification-email", destination: "/connexion", permanent: false }
    ];
  }
};

export default nextConfig;
