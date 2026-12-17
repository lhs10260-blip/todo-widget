import { Widget, Script, Button, HStack, Image, Link, Text, VStack } from "scripting"
import { YansolChange } from "./app_intents"
import { read, sorted } from "./model"

function ListWidget() {
  const small = Widget.family === "systemSmall"
  const maxRows = small || Widget.family === "systemMedium" ? 6 : 13
  // This host draws to the widget edges. Inset the whole stack before
  // allocating rows, so the first and last buttons clear all four corners.
  const horizontal = small ? 12 : 16
  const vertical = small ? 12 : 14
  const available = Widget.displaySize.height - 2 * vertical
  const limit = Math.max(1, Math.min(maxRows, Math.floor(available / 18)))
  const height = Math.max(16, Math.min(25, Math.floor(available / limit)))
  const rows = sorted(read()).slice(0, limit)
  const open = Script.createRunSingleURLScheme(Script.name)
  const add = Script.createRunSingleURLScheme(Script.name, {add:"1"})
  if (rows.length === 0) return (
    <Link url={add}>
      <Text font={13} foregroundStyle="label">할 일 추가</Text>
    </Link>
  )
  return (
    <VStack alignment="leading" spacing={0}
      padding={{horizontal,vertical}}
      frame={{maxWidth:"infinity",maxHeight:"infinity",alignment:"topLeading"}}>
      {rows.map(({row,topic}) => (
        <HStack spacing={2} frame={{height}}>
          <Button buttonStyle="plain" intent={YansolChange({id:row.id,field:"done",value:!row.rank})}>
            <Image systemName={row.rank ? "checkmark.square.fill" : "square"}
              foregroundStyle={row.rank ? "secondaryLabel" : "tertiaryLabel"}
              font={small ? 11 : 12} frame={{width:small ? 19 : 23,height}} />
          </Button>
          <Link url={open}>
            <HStack spacing={3} frame={{maxWidth:"infinity",alignment:"leading"}}>
              <Text font={small ? 12 : 13} lineLimit={1}
                fontWeight={row.star ? "bold" : "regular"}
                foregroundStyle={row.rank ? "secondaryLabel" : "label"}
                strikethrough={row.rank ? "gray" : undefined}
                frame={{maxWidth:"infinity",alignment:"leading"}}>{row.text}</Text>
              {!small && topic ? <Text font={10} lineLimit={1} foregroundStyle="secondaryLabel"
                frame={{maxWidth:70,alignment:"trailing"}}>{topic}</Text> : null}
            </HStack>
          </Link>
          <Button buttonStyle="plain" intent={YansolChange({id:row.id,field:"star",value:!row.star})}>
            <Image systemName={row.star ? "star.fill" : "star"}
              foregroundStyle={row.star ? "#FFBA00" : "tertiaryLabel"}
              font={small ? 13 : 14} frame={{width:small ? 18 : 22,height}} />
          </Button>
        </HStack>
      ))}
    </VStack>
  )
}
Widget.present(<ListWidget />)
