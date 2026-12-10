import assert from 'node:assert/strict';
import test from 'node:test';
import { anchors, check, codeBlocks, frontmatter, relativeLinks, slug, tutorialChatProblems, versions } from './check-skills.mjs';

test('frontmatter reads name and description', () => {
    assert.deepEqual(frontmatter('---\nname: a-b\ndescription: Does x.\n---\n# T\n'), { name: 'a-b', description: 'Does x.' });
    assert.equal(frontmatter('# no frontmatter\n'), null);
});

test('slug and anchors follow GitHub headings', () => {
    assert.equal(slug('Exchange messages between Unity and a browser'), 'exchange-messages-between-unity-and-a-browser');
    assert.equal(slug('Native transport (engine 0.8)'), 'native-transport-engine-08');
    assert.equal(slug('Unity とブラウザでメッセージをやり取りする'), 'unity-とブラウザでメッセージをやり取りする');
    assert.deepEqual([...anchors('# A\n```\n# not a heading\n```\n## A\n')], ['a', 'a-1']);
});

test('relativeLinks skips URLs', () => {
    assert.deepEqual(relativeLinks('[a](../x.md#y) [b](https://e.example/) [c](mailto:x)'), ['../x.md#y']);
});

test('codeBlocks removes list indentation', () => {
    assert.deepEqual(codeBlocks('1. x\n\n   ```json\n   {"a":1}\n   ```\n', 'json'), ['{"a":1}']);
});

test('tutorialChatProblems wants one identical script per README', () => {
    const doc = body => `\`\`\`csharp\nclass TutorialChat ${body}\n\`\`\`\n`;
    assert.deepEqual(tutorialChatProblems({ a: doc('{}'), b: doc('{}') }), []);
    assert.deepEqual(tutorialChatProblems({ a: doc('{}'), b: doc('{ }'), c: 'none' }),
        ['b: TutorialChat differs from a', 'c: expected one csharp TutorialChat block']);
});

test('versions finds release and beta versions', () => {
    assert.deepEqual([...versions('engine 0.8.0-beta.6 and 0.7.1; Unity 6000.0')], ['0.8.0-beta.6', '0.7.1']);
});

test('the skills in this repository agree with the guides', () => {
    assert.deepEqual(check(), []);
});
