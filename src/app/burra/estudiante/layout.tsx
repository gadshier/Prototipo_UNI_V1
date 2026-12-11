import { MarcoCelular } from "@/compartido/componentes/MarcoCelular";

export default function LayoutEstudiante({ children }: LayoutProps<"/burra/estudiante">) {
  return <MarcoCelular>{children}</MarcoCelular>;
}
