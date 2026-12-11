"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

type Props = { a: string; texto: string };

/**
 * Redirección para la compilación estática (`output: 'export'` no admite
 * redirecciones del servidor). Deja un enlace visible por si el guion no corre.
 */
export function Redireccion({ a, texto }: Props) {
  const router = useRouter();
  useEffect(() => {
    router.replace(a);
  }, [a, router]);

  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <Link href={a} className="text-cuerpo-sm font-medium text-acento underline">
        {texto}
      </Link>
    </div>
  );
}
