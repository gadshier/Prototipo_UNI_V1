import { MarcoCelular } from "@/compartido/componentes/MarcoCelular";

export default function LayoutConductor({ children }: LayoutProps<"/burra/conductor">) {
  return <MarcoCelular>{children}</MarcoCelular>;
}
