#!/usr/bin/env python3
"""Build the iPhone shortcut "Make a PractiReel" (unsigned) — Share sheet → optional instruction → POST /api/share → show the reply.

The file holds no key: when someone adds the shortcut, iOS asks for their share key once (an import question). That
makes one file work for every account. iOS only imports SIGNED shortcut files, so sign it once on a Mac:

    python3 scripts/make-share-shortcut.py /tmp/Make-a-PractiReel-unsigned.shortcut
    shortcuts sign --mode anyone --input /tmp/Make-a-PractiReel-unsigned.shortcut --output public/shortcuts/Make-a-PractiReel.shortcut

The app (Me → Share from Instagram) offers public/shortcuts/Make-a-PractiReel.shortcut once it exists.
Usage: make-share-shortcut.py <output> [hub url]
"""
import plistlib
import sys
import uuid

OUT = sys.argv[1] if len(sys.argv) > 1 else 'Make-a-PractiReel-unsigned.shortcut'
HUB = (sys.argv[2] if len(sys.argv) > 2 else 'https://practireels.srshti.co.in').rstrip('/')
OBJ = '￼'  # where a variable sits inside a text field


def text(value, attachments=None):
    """A text field; attachments maps a character position to a variable."""
    return {'WFSerializationType': 'WFTextTokenString', 'Value': {'string': value, 'attachmentsByRange': {f'{{{pos}, 1}}': ref for pos, ref in (attachments or {}).items()}}}


def output_of(action_uuid, name):
    return {'Type': 'ActionOutput', 'OutputUUID': action_uuid, 'OutputName': name}


def dictionary(items):
    return {'WFSerializationType': 'WFDictionaryFieldValue', 'Value': {'WFDictionaryFieldValueItems': [{'WFItemType': 0, 'WFKey': text(key), 'WFValue': value} for key, value in items]}}


KEY = str(uuid.uuid4()).upper()
ASK = str(uuid.uuid4()).upper()
SEND = str(uuid.uuid4()).upper()
actions = [
    # 0: the person's share key (filled in by the import question below).
    {'WFWorkflowActionIdentifier': 'is.workflow.actions.gettext', 'WFWorkflowActionParameters': {'UUID': KEY, 'WFTextActionText': ''}},
    # 1: an optional instruction for the script ("make it for kids' parents"); Done with nothing is fine.
    {'WFWorkflowActionIdentifier': 'is.workflow.actions.ask', 'WFWorkflowActionParameters': {
        'UUID': ASK, 'WFAskActionPrompt': 'Anything to change or add? (optional)', 'WFInputType': 'Text', 'WFAskActionDefaultAnswer': ''}},
    # 2: send what was shared (an Instagram reel link) and the instruction to PractiReel.
    {'WFWorkflowActionIdentifier': 'is.workflow.actions.downloadurl', 'WFWorkflowActionParameters': {
        'UUID': SEND, 'WFURL': f'{HUB}/api/share', 'WFHTTPMethod': 'POST', 'ShowHeaders': True,
        'WFHTTPHeaders': dictionary([('Authorization', text(f'Bearer {OBJ}', {7: output_of(KEY, 'Text')}))]),
        'WFHTTPBodyType': 'JSON',
        'WFJSONValues': dictionary([('text', text(OBJ, {0: {'Type': 'ExtensionInput'}})), ('notes', text(OBJ, {0: output_of(ASK, 'Provided Input')}))]),
    }},
    # 3: PractiReel's one-line answer ("Got it! Writing your script…").
    {'WFWorkflowActionIdentifier': 'is.workflow.actions.showresult', 'WFWorkflowActionParameters': {'Text': text(OBJ, {0: output_of(SEND, 'Contents of URL')})}},
]
shortcut = {
    'WFWorkflowClientVersion': '2302.0.4', 'WFWorkflowMinimumClientVersion': 900, 'WFWorkflowMinimumClientVersionString': '900',
    'WFWorkflowIcon': {'WFWorkflowIconStartColor': 431817727, 'WFWorkflowIconGlyphNumber': 59511},
    'WFWorkflowTypes': ['ActionExtension'],  # shows in the Share sheet
    'WFWorkflowInputContentItemClasses': ['WFURLContentItem', 'WFStringContentItem', 'WFRichTextContentItem', 'WFSafariWebPageContentItem'],
    'WFWorkflowHasShortcutInputVariables': True,
    # Run from the Home Screen or Shortcuts app instead: use the link on the clipboard.
    'WFWorkflowNoInputBehavior': {'Name': 'WFWorkflowNoInputBehaviorGetClipboard', 'Parameters': {}},
    'WFWorkflowImportQuestions': [{'ActionIndex': 0, 'Category': 'Parameter', 'ParameterKey': 'WFTextActionText', 'DefaultValue': '',
                                   'Text': 'Paste your PractiReel share key (in PractiReel: Me → Share from Instagram → Copy key).'}],
    'WFWorkflowOutputContentItemClasses': [], 'WFQuickActionSurfaces': [], 'WFWorkflowActions': actions,
}
with open(OUT, 'wb') as handle:
    plistlib.dump(shortcut, handle, fmt=plistlib.FMT_BINARY)
print(OUT)
