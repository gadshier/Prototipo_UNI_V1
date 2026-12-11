import { MarcoCelular } from "@/compartido/componentes/MarcoCelular";

export default function LayoutEstudiante({ children }: LayoutProps<"/comedor/estudiante">) {
  return <MarcoCelular>{children}</MarcoCelular>;
}
