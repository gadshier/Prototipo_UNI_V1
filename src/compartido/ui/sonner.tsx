"use client"

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

// Los prototipos usan solo modo claro: el tema UNI cambia el acento, no el fondo.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radio-tarjeta)",
        } as React.CSSProperties
      }
      {...props}
      // Textos para lectores de pantalla (Sonner los trae en inglés).
      customAriaLabel={props.customAriaLabel ?? "Notificaciones (Alt+T)"}
      toastOptions={{ closeButtonAriaLabel: "Cerrar aviso", ...props.toastOptions }}
    />
  )
}

export { Toaster }
