import { BANGLADESH_GEO, CATEGORIES } from '../data/bangladeshGeo';

export function downloadStandaloneWebFormHtml(): void {
  const geoJson = JSON.stringify(BANGLADESH_GEO);
  const catsJson = JSON.stringify(CATEGORIES.map(({ id, name, unit }) => ({ id, name, unit })));

  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Lagbe 360° – বিজ্ঞাপন জমা দেওয়ার ওয়েব ফর্ম</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Tiro+Bangla&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #f6f7f3;
      --card: #ffffff;
      --ink: #17211e;
      --muted: #54635d;
      --line: #dce3de;
      --green: #0f5c4d;
      --green-soft: #e5f2ed;
      --amber: #f2b134;
      --amber-ink: #3b2800;
      --red: #b83b2e;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0f1613;
        --card: #16211d;
        --ink: #eaf1ed;
        --muted: #98aba4;
        --line: #25342e;
        --green: #4fc3a1;
        --green-soft: #173128;
        --amber: #f2b134;
        --amber-ink: #2a1d00;
        --red: #ff8a7a;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: "Hind Siliguri", system-ui, -apple-system, sans-serif;
      line-height: 1.6;
      padding: 24px 16px 48px;
    }
    .container {
      max-width: 720px;
      margin: 0 auto;
    }
    .header {
      margin-bottom: 20px;
    }
    .brand {
      font-family: "Tiro Bangla", "Hind Siliguri", serif;
      font-size: 28px;
      font-weight: 700;
      color: var(--green);
      margin: 0;
    }
    .subtitle {
      margin: 4px 0 0;
      color: var(--muted);
      font-size: 15px;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 24px;
    }
    .seg {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      background: var(--bg);
      padding: 4px;
      border-radius: 12px;
      margin-bottom: 16px;
    }
    .seg button {
      border: 0;
      border-radius: 9px;
      padding: 10px 12px;
      font: 600 14px "Hind Siliguri", sans-serif;
      cursor: pointer;
      background: transparent;
      color: var(--muted);
    }
    .seg button[aria-pressed="true"][data-kind="offer"] {
      background: var(--green);
      color: #ffffff;
    }
    .seg button[aria-pressed="true"][data-kind="req"] {
      background: var(--amber);
      color: var(--amber-ink);
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    @media (max-width: 600px) {
      .grid { grid-template-columns: 1fr; }
    }
    .field { margin-bottom: 14px; }
    label {
      display: block;
      font-size: 14px;
      font-weight: 600;
      margin-bottom: 6px;
    }
    input, select, textarea {
      width: 100%;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--line);
      background: var(--bg);
      color: var(--ink);
      font: inherit;
      font-size: 14px;
    }
    input:focus-visible, select:focus-visible, textarea:focus-visible, button:focus-visible {
      outline: 2px solid var(--amber);
      outline-offset: 2px;
    }
    .error {
      color: var(--red);
      font-size: 13px;
      font-weight: 600;
      margin: 8px 0 0;
      display: none;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid var(--line);
    }
    .btn {
      border-radius: 10px;
      padding: 10px 18px;
      font: 600 14px "Hind Siliguri", sans-serif;
      cursor: pointer;
      border: 1px solid var(--line);
      background: transparent;
      color: var(--ink);
    }
    .btn.primary {
      border-color: var(--green);
      background: var(--green);
      color: #ffffff;
    }
    .preview-img {
      width: 100%;
      max-height: 200px;
      object-fit: cover;
      border-radius: 12px;
      margin-top: 10px;
      display: none;
    }
    .result {
      margin-top: 20px;
      background: var(--green-soft);
      border: 1px solid var(--green);
      border-radius: 14px;
      padding: 18px;
      display: none;
    }
    .result h3 { margin: 0 0 8px; color: var(--green); }
    .meta { font-size: 13px; color: var(--muted); }
    @media print {
      .actions, #adForm { display: none !important; }
      .result { display: block !important; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 class="brand">Lagbe 360° — বিজ্ঞাপন ফর্ম</h1>
      <p class="subtitle">বাসা ভাড়া, ভ্যান-পিকআপ, টিউশন ও দোকান-অফিসের তথ্য জমা দিন</p>
    </div>

    <div class="card">
      <form id="adForm" novalidate>
        <label>বিজ্ঞাপনের ধরন</label>
        <div class="seg" role="group" aria-label="বিজ্ঞাপনের ধরন">
          <button type="button" data-kind="offer" aria-pressed="true">দিচ্ছি (অফার)</button>
          <button type="button" data-kind="req" aria-pressed="false">খুঁজছি (রিকোয়েস্ট)</button>
        </div>

        <div class="grid">
          <div class="field">
            <label for="cat">ক্যাটেগরি</label>
            <select id="cat"></select>
          </div>
          <div class="field">
            <label for="price">দাম বা ভাড়া (টাকা)</label>
            <input id="price" type="number" min="0" inputmode="numeric" placeholder="যেমন: ১২০০০" required />
          </div>
        </div>

        <div class="field">
          <label for="title">শিরোনাম</label>
          <input id="title" type="text" placeholder="যেমন: ২ রুমের ফ্ল্যাট ভাড়া, মিরপুর ১০" required />
        </div>

        <div class="grid">
          <div class="field">
            <label for="division">বিভাগ</label>
            <select id="division" required></select>
          </div>
          <div class="field">
            <label for="district">জেলা</label>
            <select id="district" disabled required></select>
          </div>
        </div>

        <div class="grid">
          <div class="field">
            <label for="area">এলাকা (থানা/মহল্লা)</label>
            <input id="area" type="text" placeholder="যেমন: মিরপুর ১০" />
          </div>
          <div class="field">
            <label for="phone">ফোন নম্বর</label>
            <input id="phone" type="tel" inputmode="tel" placeholder="01XXXXXXXXX" required />
          </div>
        </div>

        <div class="grid">
          <div class="field">
            <label for="duration">বিজ্ঞাপনের মেয়াদ (সময়কাল)</label>
            <select id="duration">
              <option value="7">৭ দিন</option>
              <option value="15">১৫ দিন</option>
              <option value="30" selected>৩০ দিন</option>
              <option value="60">৬০ দিন</option>
              <option value="90">৯০ দিন</option>
              <option value="custom">কাস্টম (নিজের মতো দিন)</option>
            </select>
          </div>
          <div class="field" id="customDaysWrap" style="display:none;">
            <label for="customDays">কাস্টম দিন (১–৩৬৫)</label>
            <input id="customDays" type="number" min="1" max="365" inputmode="numeric" value="45" placeholder="যেমন: ৪৫" />
          </div>
        </div>

        <div class="field">
          <label for="desc">বিস্তারিত বিবরণ</label>
          <textarea id="desc" rows="3" placeholder="সুবিধা, শর্ত এবং যোগাযোগের সময় লিখুন"></textarea>
        </div>

        <div class="field">
          <label for="photo">ছবি (ঐচ্ছিক)</label>
          <input id="photo" type="file" accept="image/*" />
          <img id="previewImg" class="preview-img" alt="নির্বাচিত ছবির প্রিভিউ" />
        </div>

        <p id="err" class="error" role="alert"></p>

        <div class="actions">
          <button type="reset" class="btn" id="resetBtn">ফর্ম পরিষ্কার করুন</button>
          <button type="submit" class="btn primary">তথ্য জমা দিন</button>
        </div>
      </form>

      <div id="resultBox" class="result" aria-live="polite"></div>
    </div>
  </div>

  <script>
    var GEO = ${geoJson};
    var CATS = ${catsJson};
    var currentKind = "offer";
    var $ = function(id) { return document.getElementById(id); };

    function toBn(val) {
      return String(val).replace(/\\d/g, function(d) { return "০১২৩৪৫৬৭৮৯"[d]; });
    }

    CATS.forEach(function(c) {
      $("cat").add(new Option(c.name, c.id));
    });

    $("division").add(new Option("বিভাগ বেছে নিন", ""));
    Object.keys(GEO).forEach(function(d) {
      $("division").add(new Option(d, d));
    });
    $("district").add(new Option("জেলা বেছে নিন", ""));

    $("division").addEventListener("change", function() {
      var dv = this.value;
      var distSel = $("district");
      distSel.innerHTML = "";
      distSel.add(new Option("জেলা বেছে নিন", ""));
      distSel.disabled = !dv;
      (GEO[dv] || []).forEach(function(item) {
        distSel.add(new Option(item, item));
      });
    });

    document.querySelectorAll(".seg button").forEach(function(btn) {
      btn.addEventListener("click", function() {
        currentKind = btn.dataset.kind;
        document.querySelectorAll(".seg button").forEach(function(b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
      });
    });

    $("photo").addEventListener("change", function() {
      var file = this.files && this.files[0];
      if (!file) {
        $("previewImg").style.display = "none";
        return;
      }
      var reader = new FileReader();
      reader.onload = function() {
        $("previewImg").src = reader.result;
        $("previewImg").style.display = "block";
      };
      reader.readAsDataURL(file);
    });

    $("duration").addEventListener("change", function() {
      $("customDaysWrap").style.display = this.value === "custom" ? "block" : "none";
    });

    $("resetBtn").addEventListener("click", function() {
      $("err").style.display = "none";
      $("resultBox").style.display = "none";
      $("previewImg").style.display = "none";
      $("customDaysWrap").style.display = "none";
      $("district").innerHTML = "";
      $("district").add(new Option("জেলা বেছে নিন", ""));
      $("district").disabled = true;
    });

    $("adForm").addEventListener("submit", function(e) {
      e.preventDefault();
      var title = $("title").value.trim();
      var price = parseInt($("price").value, 10);
      var dv = $("division").value;
      var ds = $("district").value;
      var area = $("area").value.trim();
      var phone = $("phone").value.replace(/\\D/g, "");
      var desc = $("desc").value.trim();
      var catId = $("cat").value;
      var catObj = CATS.find(function(c) { return c.id === catId; }) || CATS[0];
      var durChoice = $("duration").value;
      var days = durChoice === "custom" ? parseInt($("customDays").value, 10) : parseInt(durChoice, 10);

      if (!title || isNaN(price) || price < 0 || !dv || !ds || !/^01\\d{9}$/.test(phone)) {
        $("err").textContent = "শিরোনাম, বিভাগ, জেলা, দাম এবং ১১ সংখ্যার ফোন নম্বর (01 দিয়ে শুরু) সঠিকভাবে দিন।";
        $("err").style.display = "block";
        return;
      }
      if (isNaN(days) || days < 1 || days > 365) {
        $("err").textContent = "মেয়াদ ১ থেকে ৩৬৫ দিনের মধ্যে লিখুন।";
        $("err").style.display = "block";
        return;
      }

      $("err").style.display = "none";
      var box = $("resultBox");
      box.innerHTML = "";
      var h = document.createElement("h3");
      h.textContent = "ফর্মের তথ্য সফলভাবে সংগৃহীত হয়েছে";
      var p1 = document.createElement("p");
      p1.innerHTML = "<strong>" + title.replace(/</g, "&lt;") + "</strong> — ৳" + toBn(price) + catObj.unit;
      var p2 = document.createElement("p");
      p2.className = "meta";
      p2.textContent = catObj.name + " · " + (currentKind === "offer" ? "দিচ্ছি" : "খুঁজছি") + " · মেয়াদ: " + toBn(days) + " দিন · " + (area ? area + ", " : "") + ds + ", " + dv + " · ফোন: " + toBn(phone);
      var p3 = document.createElement("p");
      p3.textContent = desc || "বিস্তারিত বিবরণ দেওয়া হয়নি।";
      var printBtn = document.createElement("button");
      printBtn.type = "button";
      printBtn.className = "btn";
      printBtn.textContent = "কপি প্রিন্ট / PDF সংরক্ষণ";
      printBtn.onclick = function() { window.print(); };
      box.appendChild(h);
      box.appendChild(p1);
      box.appendChild(p2);
      box.appendChild(p3);
      box.appendChild(printBtn);
      box.style.display = "block";
    });
  </script>
</body>
</html>
`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lagbe-web-form.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
