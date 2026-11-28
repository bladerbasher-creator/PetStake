const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
    getMaxPage,
    parseCompactValue,
    parsePetCards,
    writeCatalogAtomically
} = require('../services/ps99CatalogSync');

const cardHtml = `
<nav class="pager">
  <a href="values.php?category=Huges">1</a>
  <a href="values.php?category=Huges&amp;page=3">3</a>
  <a href="values.php?category=Huges&amp;page=19">19</a>
</nav>
<div class="grid">
  <a class="pet v-gold" href="https://petsimulatorvalues.com/details.php?Name=Golden+Huge+Cat&amp;category=Huges">
    <div class="pet-art"><img src="/Admin/Image/Value/Golden Huge Cat.png" alt=""></div>
    <div class="pet-name">Golden Huge Cat</div>
    <div class="pet-variant">Golden</div>
    <div class="value ">1.25B</div>
  </a>
  <a class="pet v-normal" href="https://petsimulatorvalues.com/details.php?Name=Huge+Soon+Pet&amp;category=Huges">
    <div class="pet-art"><img src="/Admin/Image/Value/Huge Soon Pet.png" alt=""></div>
    <div class="pet-name">Huge Soon Pet</div>
    <div class="pet-variant">Normal</div>
    <div class="value ">SOON</div>
  </a>
</div>`;

assert.strictEqual(parseCompactValue('13.7B'), 13700000000);
assert.strictEqual(parseCompactValue('610M'), 610000000);
assert.strictEqual(parseCompactValue('1,250'), 1250);
assert.throws(() => parseCompactValue('N/A'), /Unsupported PS99 value/);
assert.strictEqual(getMaxPage(cardHtml), 19);

let unpricedCount = 0;
const pets = parsePetCards(cardHtml, 'Huges', {
    onUnpriced: () => { unpricedCount += 1; }
});
const [pet, unpricedPet] = pets;
assert.strictEqual(pets.length, 2);
assert.strictEqual(unpricedCount, 1);
assert.strictEqual(pet.name, 'Golden Huge Cat');
assert.strictEqual(pet.category, 'Huges');
assert.strictEqual(pet.variants[0].variant, 'Golden');
assert.strictEqual(pet.variants[0].display_name, 'Golden Huge Cat');
assert.strictEqual(pet.variants[0].tokens, 1250000000);
assert.strictEqual(pet.image_url, 'https://petsimulatorvalues.com/Admin/Image/Value/Golden%20Huge%20Cat.png');
assert.strictEqual(pet.source, 'petsimulatorvalues.com');
assert.strictEqual(unpricedPet.name, 'Huge Soon Pet');
assert.strictEqual(unpricedPet.value_available, false);
assert.strictEqual(unpricedPet.variants[0].tokens, 0);

const testAtomicCatalogWrite = async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ps99-catalog-test-'));
    const target = path.join(directory, 'catalog.json');
    try {
        fs.writeFileSync(target, '{"old":true}', 'utf8');
        await writeCatalogAtomically(target, { game: 'PS99', items: [{ name: 'Huge Cat' }] });
        assert.deepStrictEqual(JSON.parse(fs.readFileSync(target, 'utf8')), {
            game: 'PS99',
            items: [{ name: 'Huge Cat' }]
        });
    } finally {
        if (fs.existsSync(target)) fs.unlinkSync(target);
        fs.rmdirSync(directory);
    }
};

testAtomicCatalogWrite()
    .then(() => console.log('PS99 catalog parser tests passed.'))
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    });
