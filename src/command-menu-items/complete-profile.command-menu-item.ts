import { defineCommandMenuItem, STANDARD_OBJECT } from 'twenty-sdk/define';

import {
  COMPLETE_PROFILE_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  COMPLETE_PROFILE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

// Expose le bouton de complétion depuis une (ou plusieurs) fiche(s) Company sélectionnée(s).
export default defineCommandMenuItem({
  universalIdentifier: COMPLETE_PROFILE_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  label: 'Compléter via SIRENE',
  shortLabel: 'SIRENE',
  availabilityType: 'RECORD_SELECTION',
  availabilityObjectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
  frontComponentUniversalIdentifier: COMPLETE_PROFILE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
});
