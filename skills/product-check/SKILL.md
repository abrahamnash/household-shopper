---
name: product-check
description: This skill should be used when someone asks whether one product or a few are all right for their household, such as "can my daughter eat this", "is this safe for a nut allergy", "check this label", or shares a photo or link of a food label.
---

# Product check

1. Read `my-household.json`. If there is none, ask who will eat it and their allergies, then make a file with just those people. Age and "none" for allergies count as answers.
2. Get the label.
   - **Photo:** copy the ingredients, "contains" and "may contain" lines word for word. Write `[unreadable]` for anything unclear. Don't fill gaps from what you'd expect. Set `"label_from": "pack"`.
   - **Link:** copy them from the page, and put the whole product description in `page_text`, because warnings are often there.
   - **Only a name:** find the maker's page for that exact product and size. If you can't, say you need the label.
3. Write a one-item basket and run `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/shopper.py" check my-household.json basket.json`. If that path isn't filled in, the script is in `scripts/`, two folders above this file.
4. Answer in this order: the verdict, who it's for, the reason with the exact word from the label, and a swap if it's kept out.

Say it like this:

- BLOCK: "Not for Maya. The label lists casein, which is milk."
- ASK: "I can't clear this one. The list is cut off in the photo. Can you send the rest?"
- OK: "Nothing on this label matches Maya's milk allergy. Check the pack itself too, because recipes change."

Never say "safe". The label is all that was checked. Never overrule a BLOCK, even if the person has eaten it before.

If someone has already eaten it and has swelling, trouble breathing, vomiting or faintness, skip all of this. Tell them to use their epinephrine auto-injector if they have one and call 911 or the local emergency number now.
