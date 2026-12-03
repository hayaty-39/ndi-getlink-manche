import { Component, type ErrorInfo, type ReactNode } from "react";
import type { LanguageService } from "../shared/contracts";
import { Button, ButtonLink, StateScreen } from "../shared/components";

interface CrashBoundaryProps {
  language: LanguageService;
  children: ReactNode;
}

interface CrashBoundaryState {
  crashed: boolean;
}

/**
 * KH-9 — si un écran plante, l'application ne devient jamais blanche : le portail, une phrase rassurante,
 * « Retour au musée » et « Recharger ». L'en-tête et la navigation restent utilisables (la frontière entoure la page).
 * Donner une `key` différente à chaque page remet la frontière à zéro quand on change de page.
 */
export class CrashBoundary extends Component<CrashBoundaryProps, CrashBoundaryState> {
  state: CrashBoundaryState = { crashed: false };

  static getDerivedStateFromError(): CrashBoundaryState {
    return { crashed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Trace pour le développement (console locale uniquement, rien n'est envoyé).
    console.error("[CrashBoundary]", error, info.componentStack);
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    const { t } = this.props.language;
    return (
      <StateScreen
        role="alert"
        title={t("app.crash.title")}
        text={t("app.crash.text")}
        actions={
          <>
            <ButtonLink href="#/" variant="primary">
              {t("app.crash.home")}
            </ButtonLink>
            <Button variant="secondary" onClick={() => window.location.reload()}>
              {t("app.crash.reload")}
            </Button>
          </>
        }
      />
    );
  }
}
