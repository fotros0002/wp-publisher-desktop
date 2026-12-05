import { useEffect, useRef, type JSX, type MouseEvent } from 'react'
import {
  Bold, Italic, Underline, List, ListOrdered, Link2, Heading2,
  Quote, AlignLeft, Undo2, Redo2, Image as ImageIcon
} from 'lucide-react'

type Props = {
  label: string
  value: string
  onChange: (html: string) => void
  placeholder: string
  onInsertImage: () => Promise<string | null>
}

type Command = {
  label: string
  title: string
  icon: typeof Bold
  command: string
  value?: string
}

const commands: Command[] = [
  { label: 'B', title: 'Bold', icon: Bold, command: 'bold' },
  { label: 'I', title: 'Italic', icon: Italic, command: 'italic' },
  { label: 'U', title: 'Underline', icon: Underline, command: 'underline' },
  { label: 'H', title: 'Heading', icon: Heading2, command: 'formatBlock', value: 'h2' },
  { label: '•', title: 'Bulleted list', icon: List, command: 'insertUnorderedList' },
  { label: '1.', title: 'Numbered list', icon: ListOrdered, command: 'insertOrderedList' },
  { label: '❝', title: 'Quote', icon: Quote, command: 'formatBlock', value: 'blockquote' },
  { label: '↤', title: 'Align left', icon: AlignLeft, command: 'justifyLeft' },
  { label: '↶', title: 'Undo', icon: Undo2, command: 'undo' },
  { label: '↷', title: 'Redo', icon: Redo2, command: 'redo' }
]

export default function RichTextEditor({ label, value, onChange, placeholder, onInsertImage }: Props): JSX.Element {
  const editorRef = useRef<HTMLDivElement>(null)
  const pendingHtml = useRef<string | null>(null)
  const debounceTimer = useRef<number | null>(null)

  const flushChange = (): void => {
    if (debounceTimer.current !== null) window.clearTimeout(debounceTimer.current)
    debounceTimer.current = null
    if (pendingHtml.current !== null) {
      onChange(pendingHtml.current)
      pendingHtml.current = null
    }
  }

  useEffect(() => () => {
    if (debounceTimer.current !== null) window.clearTimeout(debounceTimer.current)
  }, [])

  useEffect(() => {
    const editor = editorRef.current
    if (editor && pendingHtml.current === null && editor.innerHTML !== value) editor.innerHTML = value
  }, [value])

  const runCommand = (event: MouseEvent<HTMLButtonElement>, command: string, commandValue?: string): void => {
    event.preventDefault()
    flushChange()
    editorRef.current?.focus()
    if (command === 'formatBlock') document.execCommand(command, false, commandValue)
    else document.execCommand(command, false)
    if (editorRef.current) onChange(editorRef.current.innerHTML)
  }

  const insertLink = (event: MouseEvent<HTMLButtonElement>): void => {
    event.preventDefault()
    flushChange()
    const url = window.prompt('Enter link URL')
    if (!url) return
    editorRef.current?.focus()
    document.execCommand('createLink', false, url)
    if (editorRef.current) onChange(editorRef.current.innerHTML)
  }

  const insertImage = async (event: MouseEvent<HTMLButtonElement>): Promise<void> => {
    event.preventDefault()
    flushChange()
    const url = await onInsertImage()
    if (!url) return
    editorRef.current?.focus()
    document.execCommand('insertHTML', false, `<img src="${url}" alt="" loading="lazy" />`)
    if (editorRef.current) onChange(editorRef.current.innerHTML)
  }

  return <div className="full-field wp-editor-field">
    <span className="editor-label">{label}</span>
    <div className="wp-editor">
      <div className="wp-editor-toolbar" role="toolbar" aria-label={label}>
        {commands.map(item => {
          const Icon = item.icon
          return <button key={item.command + item.title} type="button" title={item.title}
            aria-label={item.title} onMouseDown={event => runCommand(event, item.command, item.value)}>
            <Icon size={15} />
          </button>
        })}
        <button type="button" title="Insert link" aria-label="Insert link" onMouseDown={insertLink}><Link2 size={15}/></button>
        <button type="button" title="Insert image" aria-label="Insert image" onMouseDown={event => void insertImage(event)}><ImageIcon size={15}/></button>
      </div>
      <div ref={editorRef} className="wp-editor-content" contentEditable suppressContentEditableWarning
        role="textbox" aria-multiline="true" data-placeholder={placeholder}
        onInput={event => {
          pendingHtml.current = event.currentTarget.innerHTML
          if (debounceTimer.current !== null) window.clearTimeout(debounceTimer.current)
          debounceTimer.current = window.setTimeout(flushChange, 350)
        }}
        onBlur={flushChange} />
      <div className="wp-editor-footer"><span>Visual editor</span><span>HTML content is saved with the product draft</span></div>
    </div>
  </div>
}
