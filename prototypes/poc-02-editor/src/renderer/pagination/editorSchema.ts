import type { JSONContent } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { TextStyleKit } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { PageBreak } from '../extensions/PageBreak';
import { ParagraphLayout } from '../extensions/ParagraphLayout';
import { BlockId } from '../extensions/BlockId';
import { RsBlockAttributes } from '../extensions/RsBlockAttributes';

export function createDocument(content: string): JSONContent {
  return {
    type: 'doc',
    content: content.split(/\r?\n/u).map((paragraph) => ({
      type: 'paragraph',
      content: paragraph ? [{ type: 'text', text: paragraph }] : [],
    })),
  };
}

export function createEditorExtensions() {
  return [
    StarterKit,
    TextStyleKit,
    ParagraphLayout,
    PageBreak,
    BlockId,
    RsBlockAttributes,
    Superscript,
    Subscript,

    Highlight.configure({
      multicolor: true,
    }),

    TextAlign.configure({
      types: ['heading', 'paragraph'],
    }),

    Placeholder.configure({
      placeholder: 'Commencez à écrire votre histoire...',
    }),
  ];
}
