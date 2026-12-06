
import React, { useEffect, useRef } from 'react';

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Add a detailed description...',
}) {
  const editorRef = useRef(null);
  const lastExternalValue = useRef(value);

  useEffect(() => {
    if (editorRef.current && value !== lastExternalValue.current) {
      if (editorRef.current.innerHTML !== (value || '')) {
        editorRef.current.innerHTML = value || '';
      }
      lastExternalValue.current = value;
    }
  }, [value]);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== (value || '')) {
      editorRef.current.innerHTML = value || '';
    }
  }, []);

  const execCommand = (command, arg = null) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);

    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      lastExternalValue.current = html;
      onChange(html);
    }
  };

  const wrapCode = () => {
    const selection = window.getSelection();

    if (!selection || selection.rangeCount === 0) return;

    const text = selection.toString();
    if (!text) return;

    execCommand(
      'insertHTML',
      `<code>${text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code>`
    );
  };

  const handleInput = () => {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      lastExternalValue.current = html;
      onChange(html);
    }
  };

  const toolbarButton =
    'px-2.5 py-1 text-xs rounded-md border border-transparent transition-all duration-150 hover:border-teal-500/30 hover:bg-teal-500/10 hover:text-teal-500';

  return (
    <div
      className="rounded-xl overflow-hidden transition-all duration-200"
      style={{
        backgroundColor: 'var(--surface-secondary)',
        border: '1px solid var(--border-color)',
      }}
    >
      {/* Formatting Toolbar */}
      <div
        className="flex flex-wrap items-center gap-1 px-2.5 py-2"
        style={{
          backgroundColor: 'var(--surface-primary)',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <button
          type="button"
          onClick={() => execCommand('bold')}
          className={`${toolbarButton} font-bold`}
          style={{ color: 'var(--text-secondary)' }}
          title="Bold"
          aria-label="Bold"
        >
          B
        </button>

        <button
          type="button"
          onClick={() => execCommand('italic')}
          className={`${toolbarButton} italic font-serif`}
          style={{ color: 'var(--text-secondary)' }}
          title="Italic"
          aria-label="Italic"
        >
          I
        </button>

        <button
          type="button"
          onClick={() => execCommand('underline')}
          className={`${toolbarButton} underline`}
          style={{ color: 'var(--text-secondary)' }}
          title="Underline"
          aria-label="Underline"
        >
          U
        </button>

        <div
          className="w-px h-4 mx-1"
          style={{ backgroundColor: 'var(--border-color)' }}
        />

        <button
          type="button"
          onClick={() => execCommand('insertUnorderedList')}
          className={toolbarButton}
          style={{ color: 'var(--text-secondary)' }}
          title="Bullet List"
          aria-label="Bullet List"
        >
          UL
        </button>

        <button
          type="button"
          onClick={() => execCommand('insertOrderedList')}
          className={toolbarButton}
          style={{ color: 'var(--text-secondary)' }}
          title="Numbered List"
          aria-label="Numbered List"
        >
          OL
        </button>

        <button
          type="button"
          onClick={wrapCode}
          className={`${toolbarButton} font-mono`}
          style={{ color: 'var(--text-secondary)' }}
          title="Inline Code"
          aria-label="Inline Code"
        >
          {'</>'}
        </button>
      </div>

      {/* Editable Content */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        data-placeholder={placeholder}
        role="textbox"
        aria-multiline="true"
        aria-label="Task description"
        className="rich-text-content min-h-[110px] max-h-[220px] overflow-y-auto px-3.5 py-2.5 text-sm focus:outline-none"
        style={{
          color: 'var(--text-primary)',
          caretColor: 'var(--accent-primary, #2dd4bf)',
        }}
      />
    </div>
  );
}
