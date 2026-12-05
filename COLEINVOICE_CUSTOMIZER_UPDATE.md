# ColeInvoice Customizer UI Update

This update replaces the old template-selection sheet with a full-screen, mobile-first customization experience.

## Updated files
- `src/components/TemplateGallery.tsx`
- `src/components/template-gallery-responsive.css`
- `src/pages/DocumentEditor.tsx`

## What changed
- Full-screen Customize header with Back and Save actions.
- Larger live invoice preview using the current document data.
- Horizontally scrolling template categories.
- Horizontally scrolling template preview cards.
- Immediate template preview updates without closing the customizer.
- Bottom customization toolbar for Templates, Color, Font Size, Options, Logo and Signature.
- Color choices map to the existing template color designs.
- Logo opens the existing business details/logo editor.
- Existing premium template restrictions are preserved.
- Mobile safe-area spacing and a responsive desktop layout are included.

## Scope notes
- No database schema, authentication, subscription, invoice calculation, or export code was changed.
- Font Size and Options currently affect the on-screen preview only; they are not saved as invoice properties.
- Signature is shown as a toolbar entry, but signature-image editing is not implemented in the existing project and is clearly identified as unavailable.

## Verification
A production build could not be verified in this environment because dependency installation timed out. Run `npm ci` and `npm run build` locally before deployment.
