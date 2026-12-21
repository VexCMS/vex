import { array, defineBlock, group, richtext, row, text, textarea } from "@vexcms/core"

import { channelField, procLabelField, procLabelRightField } from "~/vex/fields/console"
import { sectionFields } from "~/vex/fields/sectionFields"

import { BLOCK_SLUG_FOUNDING_CHECKOUT } from "../constants"

export const foundingCheckoutBlock = defineBlock({
  slug: BLOCK_SLUG_FOUNDING_CHECKOUT,
  label: "Founding Checkout",
  fields: {
    ...sectionFields(),
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "Founding member", required: true }),
        procLabelRight: procLabelRightField(),
      },
    }),

    channel: channelField({ defaultValue: "CH 09" }),
    subheading: textarea({
      label: "Subheading",
      description: "What a founding member gets, under the heading and above the button.",
    }),
    price: text({
      label: "Price",
      required: true,
      defaultValue: "$795",
      description: "The offer card's price figure. Not read from the products collection — see priceId in the Paddle env instead.",
    }),
    priceNote: text({
      label: "Price Note",
      defaultValue: "one time",
    }),
    seatsLabel: text({
      label: "Seats Label",
      required: true,
      defaultValue: "{taken} of {total} founding seats taken",
      description: "`{taken}` and `{total}` are replaced with the live seat count and the cap.",
    }),
    items: array({
      label: "Questions",
      required: true,
      description: "The FAQ beside the button.",
      items: group({
        label: "Question",
        fields: {
          question: text({ label: "Question", required: true }),
          answer: richtext({ label: "Answer", required: true }),
        },
      }),
    }),
    buttonLabel: text({
      label: "Button Label",
      required: true,
      defaultValue: "Back as a founding member",
      description: "The buy button. Opens Paddle's checkout overlay.",
    }),
    note: text({
      label: "Note",
      defaultValue: "One-time payment. Checkout and receipt by Paddle.",
      description: "Small print under the button.",
    }),
    soldOutLabel: text({
      label: "Sold Out Label",
      required: true,
      defaultValue: "Every founding seat is taken.",
    }),
    unavailableLabel: text({
      label: "Unavailable Label",
      required: true,
      defaultValue: "Checkout isn't open yet.",
      description: "Shown when this deployment has no Paddle configuration.",
    }),
    errorLabel: text({
      label: "Error Label",
      required: true,
      defaultValue: "The checkout couldn't open. Please try again, or email business@vexcms.dev.",
    }),
    successHeading: text({
      label: "Success Heading",
      required: true,
      defaultValue: "Thank you for backing VexCMS",
    }),
    successBody: textarea({
      label: "Success Body",
      required: true,
      defaultValue: "Paddle has emailed your receipt.",
    }),
    optInHeading: text({
      label: "Opt-in Heading",
      required: true,
      defaultValue: "Be listed as a founding member?",
    }),
    optInBody: textarea({
      label: "Opt-in Body",
      required: true,
      defaultValue:
        "Add your GitHub username so your bug reports get priority, and choose whether to be listed in the README. Both are optional.",
      description: "Shown after paying only when the checkout started from a Paddle payment link, which can't carry these details.",
    }),
    githubUsernameLabel: text({
      label: "GitHub Username Label",
      required: true,
      defaultValue: "GitHub username (optional)",
    }),
    githubUsernameHint: text({
      label: "GitHub Username Hint",
      defaultValue: "Used to recognise your bug reports and roadmap votes.",
    }),
    githubUsernameError: text({
      label: "GitHub Username Error",
      required: true,
      defaultValue: "That isn't a valid GitHub username.",
    }),
    displayNameLabel: text({
      label: "Display Name Label",
      required: true,
      defaultValue: "Display name",
    }),
    consentLabel: text({
      label: "Consent Label",
      required: true,
      defaultValue: "List this name publicly in the VexCMS README.",
    }),
    optInButtonLabel: text({
      label: "Opt-in Button Label",
      required: true,
      defaultValue: "List me",
    }),
    pendingLabel: text({
      label: "Pending Label",
      required: true,
      defaultValue: "Confirming purchase…",
    }),
    listedBody: textarea({
      label: "Listed Body",
      required: true,
      defaultValue: "You're on the list. It appears at the next README update.",
    }),
    savedBody: text({
      label: "Saved Body",
      required: true,
      defaultValue: "Saved. Thanks!",
      description: "Shown after the payment-link form saves details that don't include a listing.",
    }),
    githubSavedLabel: text({
      label: "GitHub Saved Label",
      required: true,
      defaultValue: "Bug reports from @{username} get priority.",
      description: "Shown after paying once a GitHub username is saved. `{username}` is replaced with it.",
    }),
    overCapBody: textarea({
      label: "Over-cap Body",
      required: true,
      defaultValue: "The last founding seat sold just before your payment went through, so we've refunded it in full. Paddle emails you when the refund is processed.",
    }),
    signInButtonLabel: text({
      label: "Sign-in Button Label",
      required: true,
      defaultValue: "Back the project",
    }),
    signInNote: text({
      label: "Sign-in Note",
      required: true,
      defaultValue: "Founding membership belongs to your vexcms.dev account. Sign in or create one.",
    }),
    githubFromAccountHint: text({
      label: "GitHub From Account Hint",
      required: true,
      defaultValue: "From your GitHub sign-in.",
    }),
    memberActiveLabel: text({
      label: "Member Active Label",
      required: true,
      defaultValue: "You're a founding member. Thank you.",
    }),
    memberDisputedLabel: text({
      label: "Member Disputed Label",
      required: true,
      defaultValue: "Your payment is under review, so your listing is hidden for now.",
    }),
    memberSaveLabel: text({
      label: "Member Save Label",
      required: true,
      defaultValue: "Save",
    }),
    listingRemoveLabel: text({
      label: "Listing Remove Label",
      required: true,
      defaultValue: "Remove me from the list",
    }),
  },
  admin: {
    icon: "BadgeCheck",
  },
})
