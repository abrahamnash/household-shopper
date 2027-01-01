// What you'll cook: each dinner opens to a recipe. It never decides what is safe to buy; gate.js does that.
function drawRecipes(meals, h, o) {
  $("menu").replaceChildren(...meals.map(m => el("li", h.country === "GB" ? m.name.replace("chili", "chilli") : m.name)));
}
