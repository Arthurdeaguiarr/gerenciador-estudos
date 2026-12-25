import { FormularioImprevisto } from './FormularioImprevisto'
import { Janela } from './Janela'

type Props = { aoFechar: () => void; aoRegistrar: (pedido: string) => void }

// Abre no início e na conversa. O pedido é o texto que vai para o agente depois de salvar.
export function JanelaImprevisto({ aoFechar, aoRegistrar }: Props) {
  return (
    <Janela titulo="Surgiu um imprevisto" descricao="O horário sai da agenda e o agente propõe um novo plano." aoFechar={aoFechar}>
      <FormularioImprevisto
        aoCancelar={aoFechar}
        aoRegistrar={(pedido) => {
          aoFechar()
          aoRegistrar(pedido)
        }}
      />
    </Janela>
  )
}
