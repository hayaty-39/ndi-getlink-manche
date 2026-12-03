import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import "./components.css";

export type ButtonVariant = "primary" | "secondary" | "ghost";

interface LookProps {
  /** primary : doré plein · secondary : contour · ghost : texte seul. */
  variant?: ButtonVariant;
  icon?: IconName;
  iconPosition?: "start" | "end";
  children: ReactNode;
}

const classesOf = (variant: ButtonVariant, className?: string) =>
  ["ui-btn", `ui-btn--${variant}`, className].filter(Boolean).join(" ");

function Content({ icon, iconPosition, children }: Omit<LookProps, "variant">) {
  return (
    <>
      {icon && iconPosition === "start" && <Icon name={icon} />}
      {children}
      {icon && iconPosition !== "start" && <Icon name={icon} />}
    </>
  );
}

export type ButtonProps = LookProps & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

/** Bouton du système (DESIGN §7) : cible tactile ≥ 44 px, focus doré visible. */
export function Button({
  variant = "primary",
  icon,
  iconPosition = "end",
  children,
  className,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={classesOf(variant, className)} {...rest}>
      <Content icon={icon} iconPosition={iconPosition}>
        {children}
      </Content>
    </button>
  );
}

export type ButtonLinkProps = LookProps & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> & { href: string };

/** Lien qui a l'apparence d'un bouton (navigation par hash). */
export function ButtonLink({
  variant = "secondary",
  icon,
  iconPosition = "end",
  children,
  className,
  ...rest
}: ButtonLinkProps) {
  return (
    <a className={classesOf(variant, className)} {...rest}>
      <Content icon={icon} iconPosition={iconPosition}>
        {children}
      </Content>
    </a>
  );
}
