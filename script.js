document.addEventListener('DOMContentLoaded', function () {
  const assessmentForm = document.getElementById('assessmentForm');

  if (assessmentForm) {
    assessmentForm.addEventListener('submit', function (e) {
      e.preventDefault();

      // إظهار شاشة التحميل
      const loadingEl = document.getElementById('loadingState');
      if (loadingEl) loadingEl.style.display = 'flex';

      // جمع البيانات من الفورم
      const formData = {
        income: parseFloat(document.getElementById('income').value),
        expenses: parseFloat(document.getElementById('expenses').value),
        savings: parseFloat(document.getElementById('savings').value),
        invest_amount: parseFloat(document.getElementById('invest_amount').value),
        horizon: parseInt(document.getElementById('horizon').value, 10),
        q1: parseInt(document.querySelector('input[name="q1"]:checked').value, 10),
        q2: parseInt(document.querySelector('input[name="q2"]:checked').value, 10),
        q3: parseInt(document.querySelector('input[name="q3"]:checked').value, 10)
      };

      // طلب التنبؤ
      fetch("/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      })
        .then(async (response) => {
          // اقرأ أي رد (قد يكون JSON أو HTML)
          const text = await response.text();

          // حاول تحويله إلى JSON
          let data = {};
          try {
            data = JSON.parse(text);
          } catch (_) {
            data = {};
          }

          // لو الرد غير ناجح
          if (!response.ok) {
            const msg = data.error ? data.error : `HTTP ${response.status}: ${text.slice(0, 200)}`;
            throw new Error(msg);
          }

          return data;
        })
        .then((data) => {
          // نجاح
          const profileResult = getProfileData(data.risk_level);
          localStorage.setItem('userResult', JSON.stringify(profileResult));
          window.location.href = 'result.html';
        })
        .catch((error) => {
          console.error('Error:', error);
          alert('تعذر تنفيذ التحليل: ' + (error.message || 'خطأ غير معروف'));
        })
        .finally(() => {
          // إخفاء شاشة التحميل دائمًا
          if (loadingEl) loadingEl.style.display = 'none';
        });
    });
  }

  // صفحة النتائج
  const resultBadge = document.getElementById('riskBadge');
  if (resultBadge) {
    const savedData = localStorage.getItem('userResult');
    if (!savedData) {
      window.location.href = 'index.html';
      return;
    }
    const result = JSON.parse(savedData);
    displayResults(result);
  }
});

function getProfileData(level) {
  let profile = {};

  // 1. منخفض المخاطر
  if (level === 'low' || level === 0) {
    profile = {
      type: "مستوى المخاطرة المناسب لوضعك المالي: منخفض المخاطر",
      color: "var(--risk-low)",
      allocation: [
        {
          title: "ودائع وصكوك",
          percent: "60%",
          icon: "🏦",
          desc: "أدوات دخل ثابت (مثل الودائع البنكية والصكوك الحكومية) توفر عائداً دورياً مضموناً تقريباً وتحمي رأس المال من الخسارة."
        },
        {
          title: "سيولة نقدية",
          percent: "20%",
          icon: "💵",
          desc: "أموال سائلة في صناديق المرابحة اليومية؛ هدفها الأمان التام وتوفير احتياطي للطوارئ أو لاقتناص الفرص الفورية."
        },
        {
          title: "أسهم",
          percent: "15%",
          icon: "📊",
          desc: "حصص في شركات كبرى مستقرة (Blue Chip) توزع أرباحاً نقدية منتظمة، وتتميز بتذبذب سعري منخفض مقارنة بالسوق."
        },
        {
          title: "ذهب / عقار / صناديق",
          percent: "5%",
          icon: "🏠",
          desc: "أصول ملموسة أو صناديق متخصصة؛ وظيفتها الرئيسية هي حفظ القيمة الشرائية للمال والتحوط ضد ارتفاع التضخم."
        }
      ]
    };
  }
  // 2. متوسط المخاطر
  else if (level === 'medium' || level === 1) {
    profile = {
      type: "مستوى المخاطرة المناسب لوضعك المالي: متوسط المخاطر",
      color: "var(--risk-med)",
      allocation: [
        { title: "أسهم متنوعة", percent: "40%", icon: "📈", desc: "محفظة متوازنة تجمع بين أسهم العوائد وأسهم النمو لتحقيق زيادة رأس المال على المدى المتوسط." },
        { title: "صكوك وسندات", percent: "30%", icon: "📜", desc: "سندات شركات أو حكومية لتقليل مخاطر الأسهم وضمان تدفق نقدي ثابت للمحفظة." },
        { title: "عقار (REITs)", percent: "20%", icon: "🏢", desc: "صناديق استثمار عقارية متداولة تتيح لك الاستثمار في العقارات الكبرى والحصول على إيجاراتها دورياً." },
        { title: "نقد/ذهب", percent: "10%", icon: "💰", desc: "نسبة أمان للتحوط من الأزمات، وتوفير سيولة لإعادة التوازن للمحفظة عند الحاجة." }
      ]
    };
  }
  // 3. عالي المخاطر
  else {
    profile = {
      type: "مستوى المخاطرة المناسب لوضعك المالي: عالي المخاطر",
      color: "var(--risk-high)",
      allocation: [
        { title: "أسهم نمو", percent: "50%", icon: "🚀", desc: "شركات تتوسع بقوة وتعيد استثمار أرباحها؛ مخاطرها عالية لكنها قد تحقق ثروات كبيرة مستقبلاً." },
        { title: "أسواق ناشئة", percent: "20%", icon: "🌍", desc: "الاستثمار في اقتصادات الدول النامية؛ تتميز بفرص نمو هائلة غير متوفرة في الأسواق التقليدية." },
        { title: "عقار وتطوير", percent: "20%", icon: "🏗️", desc: "مشاريع تطوير عقاري رأسمالية تهدف لمضاعفة قيمة الأصل عند البيع بدلاً من الإيجار." },
        { title: "أصول بديلة", percent: "10%", icon: "💎", desc: "استثمارات جريئة (مثل الملكية الخاصة أو العملات الرقمية) لرفع سقف العوائد المتوقعة." }
      ]
    };
  }

  return profile;
}

function displayResults(data) {
  const badge = document.getElementById('riskBadge');
  if (badge) {
    badge.textContent = data.type;
    badge.style.color = data.color;
    badge.style.borderColor = data.color;
    badge.style.backgroundColor = hexToRgba(data.color);
  }

  const allocSection = document.getElementById('allocationSection');
  const allocGrid = document.getElementById('allocationGrid');

  if (allocSection && allocGrid && data.allocation) {
    allocSection.style.display = 'block';
    allocGrid.innerHTML = '';

    data.allocation.forEach(item => {
      const card = document.createElement('div');
      card.className = 'allocation-card';
      card.style.borderRightColor = data.color;

      card.innerHTML = `
        <div class="card-content">
          <span class="asset-icon">${item.icon}</span>
          <div class="text-group">
            <h4 class="asset-name">${item.title}</h4>
            <p class="asset-desc">${item.desc}</p>
          </div>
        </div>
        <div class="asset-percent" style="color: ${data.color}">${item.percent}</div>
      `;
      allocGrid.appendChild(card);
    });
  }
}

function hexToRgba(cssVar) {
  if (cssVar.includes('low')) return '#ecfdf5';
  if (cssVar.includes('med')) return '#fffbeb';
  if (cssVar.includes('high')) return '#fef2f2';
  return '#f8fafc';
}
