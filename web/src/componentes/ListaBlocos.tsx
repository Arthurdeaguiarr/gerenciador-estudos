import { List, ListItem } from '@astryxdesign/core/List'
import { Token } from '@astryxdesign/core/Token'
import type { DadosBloco } from '../api/metas'
import { nomeDoDia } from '../datas'
import { paraTexto } from '../horas'
import { nomeDoTipo } from './SeletorTipo'

// "materia", "futuro" e "disponivel" só existem em algumas telas.
type Item = DadosBloco & { materia?: string; futuro?: boolean; disponivel?: boolean }

export function ListaBlocos({ blocos }: { blocos: Item[] }) {
  return (
    <List hasDividers edge="flush" density="compact">
      {blocos.map((bloco) => (
        <ListItem
          key={`${bloco.data}-${bloco.inicioMinuto}`}
          label={`${nomeDoDia(bloco.data)}, ${paraTexto(bloco.inicioMinuto)} às ${paraTexto(bloco.fimMinuto)}`}
          description={bloco.materia ? `${bloco.materia}, ${nomeDoTipo(bloco.tipo).toLowerCase()}` : nomeDoTipo(bloco.tipo)}
          endContent={perdido(bloco) && <Token size="sm" color="orange" label="Horário perdido" />}
        />
      ))}
    </List>
  )
}

// Um bloco futuro que ficou fora dos horários livres precisa ser remarcado.
export function perdido(bloco: { futuro?: boolean; disponivel?: boolean }) {
  return bloco.futuro === true && bloco.disponivel === false
}
