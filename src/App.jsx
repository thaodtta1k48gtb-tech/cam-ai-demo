import { useMemo, useState } from "react";
import "./App.css";

const defaultData = {
  goalName: "Mua MacBook",
  targetAmount: 25000000,
  months: 6,
  income: 6000000,
  expenses: 4500000,
  currentSaving: 3000000,
  debt: 0,
  cutExpense: 1000000,
};

function formatMoney(value) {
  const number = Number(value) || 0;
  return new Intl.NumberFormat("vi-VN").format(Math.round(number)) + "đ";
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getLevel(percent) {
  if (percent >= 100) return "Khả thi cao";
  if (percent >= 75) return "Cần tối ưu thêm";
  if (percent >= 50) return "Khó đạt nếu giữ nguyên";
  return "Rủi ro cao";
}

function getRisk(percent, type, safeLoan = true) {
  if (type === "investment") return percent >= 90 ? "Trung bình" : "Cao";
  if (type === "loan") return safeLoan ? "Trung bình" : "Cao";
  if (percent >= 100) return "Thấp";
  if (percent >= 75) return "Trung bình";
  return "Cao";
}

function App() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(defaultData);

  function updateField(field, value) {
    setForm((prev) => ({
      ...prev,
      [field]:
        field === "goalName"
          ? value
          : value === ""
          ? ""
          : Number(value),
    }));
  }

  function useMacbookExample() {
    setForm(defaultData);
    setStep(2);
  }

  const result = useMemo(() => {
    const target = Number(form.targetAmount) || 0;
    const months = Number(form.months) || 1;
    const income = Number(form.income) || 0;
    const expenses = Number(form.expenses) || 0;
    const currentSaving = Number(form.currentSaving) || 0;
    const debt = Number(form.debt) || 0;
    const cutExpense = Number(form.cutExpense) || 0;

    const monthlySaving = income - expenses;
    const safeMonthlySaving = Math.max(monthlySaving, 0);
    const remaining = Math.max(target - currentSaving, 0);
    const requiredMonthly = remaining / months;

    const scenario1Amount = currentSaving + safeMonthlySaving * months;
    const scenario2Amount =
      currentSaving + (safeMonthlySaving + cutExpense) * months;

    const monthlyRate = 0.004;
    const investContribution = safeMonthlySaving + cutExpense * 0.5;
    let scenario3Amount = currentSaving * Math.pow(1 + monthlyRate, months);
    for (let i = 0; i < months; i++) {
      scenario3Amount += investContribution * Math.pow(1 + monthlyRate, months - i);
    }

    const shortfallAfterCurrent = Math.max(target - scenario1Amount, 0);
    const loanNeed = shortfallAfterCurrent;
    const loanTotalRepay = loanNeed * 1.05;
    const loanMonthlyPayment = loanNeed > 0 ? loanTotalRepay / months : 0;
    const debtRatio = income > 0 ? loanMonthlyPayment / income : 1;
    const safeLoan = debtRatio <= 0.35 && debt <= income * 2;
    const scenario4Amount = scenario1Amount + loanNeed;

    const scenarios = [
      {
        id: 1,
        name: "Giữ nguyên hiện tại",
        icon: "📌",
        amount: scenario1Amount,
        percent: clamp((scenario1Amount / target) * 100, 0, 100),
        risk: getRisk((scenario1Amount / target) * 100, "normal"),
        desc: "Dựa trên mức thu nhập và chi tiêu hiện tại.",
        advice:
          scenario1Amount >= target
            ? "Bạn có khả năng đạt mục tiêu nếu duy trì kỷ luật tài chính hiện tại."
            : "Bạn chưa đủ khả năng đạt mục tiêu nếu giữ nguyên thói quen hiện tại.",
      },
      {
        id: 2,
        name: "Tăng tiết kiệm",
        icon: "✂️",
        amount: scenario2Amount,
        percent: clamp((scenario2Amount / target) * 100, 0, 100),
        risk: getRisk((scenario2Amount / target) * 100, "normal"),
        desc: `Giả định bạn cắt giảm thêm ${formatMoney(cutExpense)}/tháng.`,
        advice:
          scenario2Amount >= target
            ? "Đây là kịch bản khá phù hợp vì không cần vay và ít rủi ro."
            : "Kịch bản này cải thiện kết quả nhưng vẫn cần kéo dài thời gian hoặc tăng thu nhập.",
      },
      {
        id: 3,
        name: "Tiết kiệm + đầu tư minh họa",
        icon: "📈",
        amount: scenario3Amount,
        percent: clamp((scenario3Amount / target) * 100, 0, 100),
        risk: getRisk((scenario3Amount / target) * 100, "investment"),
        desc: "Giả định lợi suất minh họa 0,4%/tháng, có rủi ro biến động.",
        advice:
          scenario3Amount >= target
            ? "Có thể hỗ trợ tăng tốc tích lũy, nhưng cần hiểu rõ rủi ro trước khi đầu tư."
            : "Không nên phụ thuộc hoàn toàn vào đầu tư ngắn hạn để đạt mục tiêu.",
      },
      {
        id: 4,
        name: "Vay minh họa",
        icon: "🏦",
        amount: scenario4Amount,
        percent: clamp((scenario4Amount / target) * 100, 0, 100),
        risk: getRisk(100, "loan", safeLoan),
        desc:
          loanNeed > 0
            ? `Khoản thiếu ước tính: ${formatMoney(
                loanNeed
              )}. Trả khoảng ${formatMoney(loanMonthlyPayment)}/tháng.`
            : "Bạn không cần vay trong kịch bản hiện tại.",
        advice:
          loanNeed === 0
            ? "Không cần dùng phương án vay."
            : safeLoan
            ? "Có thể xem là phương án hỗ trợ, nhưng vẫn cần cân nhắc chi phí vay."
            : "Rủi ro cao vì khoản trả hằng tháng có thể vượt ngưỡng an toàn.",
      },
    ];

    const bestScenario = scenarios.reduce((best, current) => {
      if (current.percent > best.percent) return current;
      return best;
    }, scenarios[0]);

    const explanation = `
Với mục tiêu ${form.goalName} trị giá ${formatMoney(target)} trong ${months} tháng,
bạn cần tích lũy khoảng ${formatMoney(requiredMonthly)} mỗi tháng.
Hiện tại, khả năng tiết kiệm của bạn là khoảng ${formatMoney(safeMonthlySaving)} mỗi tháng.
Nếu giữ nguyên hiện tại, bạn đạt khoảng ${Math.round(scenarios[0].percent)}% mục tiêu.
Kịch bản nổi bật nhất là "${bestScenario.name}" với mức hoàn thành khoảng ${Math.round(
      bestScenario.percent
    )}%.
CAM gợi ý bạn ưu tiên tăng tiết kiệm, kiểm soát chi tiêu và chỉ xem kịch bản vay hoặc đầu tư như phương án tham khảo có rủi ro.
    `.trim();

    return {
      monthlySaving: safeMonthlySaving,
      remaining,
      requiredMonthly,
      scenarios,
      bestScenario,
      explanation,
    };
  }, [form]);

  function speakResult() {
    if (!("speechSynthesis" in window)) {
      alert("Trình duyệt của bạn chưa hỗ trợ đọc giọng nói.");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(result.explanation);
    utterance.lang = "vi-VN";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  }

  return (
    <main className="app">
      <section className="hero-card">
        <div className="topbar">
          <div className="brand">
            <span className="cat">🐱</span>
            <div>
              <h1>CAM AI</h1>
              <p>Cat AI Money Companion</p>
            </div>
          </div>
          <span className="badge">Interactive MVP Demo</span>
        </div>

        <div className="progress-steps">
          <button className={step === 1 ? "active" : ""} onClick={() => setStep(1)}>
            1. Home
          </button>
          <button className={step === 2 ? "active" : ""} onClick={() => setStep(2)}>
            2. Mục tiêu
          </button>
          <button className={step === 3 ? "active" : ""} onClick={() => setStep(3)}>
            3. Hồ sơ
          </button>
          <button className={step === 4 ? "active" : ""} onClick={() => setStep(4)}>
            4. Kết quả
          </button>
        </div>

        {step === 1 && (
          <div className="screen home-screen">
            <div className="hero-text">
              <p className="eyebrow">Voice-first · Future Financial Simulation</p>
              <h2>Người bạn tài chính AI dành cho Gen Z Việt Nam</h2>
              <p>
                CAM AI giúp người dùng đặt mục tiêu tài chính, mô phỏng tương lai
                và hiểu rủi ro của từng lộ trình thông qua giao diện thân thiện.
              </p>

              <div className="sample-prompt">
                <span>💬</span>
                “Cam ơi, mình muốn mua MacBook 25 triệu trong 6 tháng.”
              </div>

              <div className="actions">
                <button className="primary-btn" onClick={() => setStep(2)}>
                  Bắt đầu mô phỏng
                </button>
                <button className="secondary-btn" onClick={useMacbookExample}>
                  Dùng ví dụ MacBook
                </button>
              </div>
            </div>

            <div className="mascot-card">
              <div className="big-cat">🐱</div>
              <h3>CAM đang sẵn sàng!</h3>
              <p>
                Nhập mục tiêu, hồ sơ tài chính cơ bản và để CAM mô phỏng các kịch
                bản cho bạn.
              </p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="screen">
            <div className="section-heading">
              <p className="eyebrow">Bước 1</p>
              <h2>Thiết lập mục tiêu tài chính</h2>
              <p>
                Hãy nhập mục tiêu bạn muốn đạt được. Demo này có thể dùng text thay
                cho voice input.
              </p>
            </div>

            <div className="form-grid">
              <label>
                Mục tiêu
                <input
                  type="text"
                  value={form.goalName}
                  onChange={(e) => updateField("goalName", e.target.value)}
                  placeholder="Ví dụ: Mua MacBook"
                />
              </label>

              <label>
                Số tiền mục tiêu
                <input
                  type="number"
                  value={form.targetAmount}
                  onChange={(e) => updateField("targetAmount", e.target.value)}
                />
              </label>

              <label>
                Thời gian mong muốn
                <input
                  type="number"
                  value={form.months}
                  onChange={(e) => updateField("months", e.target.value)}
                />
                <small>Đơn vị: tháng</small>
              </label>
            </div>

            <div className="chat-preview">
              <span className="avatar">🐱</span>
              <div>
                <strong>CAM hiểu rằng:</strong>
                <p>
                  Bạn muốn đạt mục tiêu <b>{form.goalName || "chưa nhập"}</b> trị giá{" "}
                  <b>{formatMoney(form.targetAmount)}</b> trong{" "}
                  <b>{form.months || 0} tháng</b>.
                </p>
              </div>
            </div>

            <div className="actions">
              <button className="secondary-btn" onClick={useMacbookExample}>
                Dùng ví dụ MacBook
              </button>
              <button className="primary-btn" onClick={() => setStep(3)}>
                Tiếp tục
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="screen">
            <div className="section-heading">
              <p className="eyebrow">Bước 2</p>
              <h2>Nhập hồ sơ tài chính cơ bản</h2>
              <p>
                MVP chỉ thu thập dữ liệu tối thiểu để mô phỏng, không yêu cầu CCCD,
                tài khoản ngân hàng hoặc thông tin định danh.
              </p>
            </div>

            <div className="form-grid">
              <label>
                Thu nhập hàng tháng
                <input
                  type="number"
                  value={form.income}
                  onChange={(e) => updateField("income", e.target.value)}
                />
              </label>

              <label>
                Chi tiêu hàng tháng
                <input
                  type="number"
                  value={form.expenses}
                  onChange={(e) => updateField("expenses", e.target.value)}
                />
              </label>

              <label>
                Tiết kiệm hiện có
                <input
                  type="number"
                  value={form.currentSaving}
                  onChange={(e) => updateField("currentSaving", e.target.value)}
                />
              </label>

              <label>
                Khoản nợ hiện tại
                <input
                  type="number"
                  value={form.debt}
                  onChange={(e) => updateField("debt", e.target.value)}
                />
              </label>

              <label>
                Có thể cắt giảm thêm mỗi tháng
                <input
                  type="number"
                  value={form.cutExpense}
                  onChange={(e) => updateField("cutExpense", e.target.value)}
                />
              </label>
            </div>

            <div className="summary-box">
              <div>
                <span>Khả năng tiết kiệm hiện tại</span>
                <strong>{formatMoney(result.monthlySaving)}/tháng</strong>
              </div>
              <div>
                <span>Số tiền còn thiếu</span>
                <strong>{formatMoney(result.remaining)}</strong>
              </div>
              <div>
                <span>Cần tích lũy mỗi tháng</span>
                <strong>{formatMoney(result.requiredMonthly)}</strong>
              </div>
            </div>

            <div className="actions">
              <button className="secondary-btn" onClick={() => setStep(2)}>
                Quay lại
              </button>
              <button className="primary-btn" onClick={() => setStep(4)}>
                Mô phỏng kết quả
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="screen result-screen">
            <div className="section-heading">
              <p className="eyebrow">Bước 3</p>
              <h2>Dashboard mô phỏng tương lai tài chính</h2>
              <p>
                CAM mô phỏng 4 kịch bản dựa trên rule-based Financial Engine phiên
                bản MVP.
              </p>
            </div>

            <div className="metric-grid">
              <div className="metric-card">
                <span>Mục tiêu</span>
                <strong>{form.goalName}</strong>
              </div>
              <div className="metric-card">
                <span>Số tiền</span>
                <strong>{formatMoney(form.targetAmount)}</strong>
              </div>
              <div className="metric-card">
                <span>Thời gian</span>
                <strong>{form.months} tháng</strong>
              </div>
              <div className="metric-card highlight">
                <span>Kịch bản nổi bật</span>
                <strong>{result.bestScenario.name}</strong>
              </div>
            </div>

            <div className="scenario-grid">
              {result.scenarios.map((scenario) => (
                <div className="scenario-card" key={scenario.id}>
                  <div className="scenario-title">
                    <span>{scenario.icon}</span>
                    <h3>{scenario.name}</h3>
                  </div>
                  <p>{scenario.desc}</p>

                  <div className="bar">
                    <div
                      className="bar-fill"
                      style={{ width: `${scenario.percent}%` }}
                    />
                  </div>

                  <div className="scenario-stats">
                    <div>
                      <span>Dự kiến đạt</span>
                      <strong>{formatMoney(scenario.amount)}</strong>
                    </div>
                    <div>
                      <span>Hoàn thành</span>
                      <strong>{Math.round(scenario.percent)}%</strong>
                    </div>
                    <div>
                      <span>Rủi ro</span>
                      <strong>{scenario.risk}</strong>
                    </div>
                  </div>

                  <div className="level">{getLevel(scenario.percent)}</div>
                  <p className="advice">{scenario.advice}</p>
                </div>
              ))}
            </div>

            <div className="cam-explain">
              <div className="avatar large">🐱</div>
              <div>
                <h3>CAM giải thích</h3>
                <p>{result.explanation}</p>
                <button className="primary-btn small" onClick={speakResult}>
                  🔊 Đọc kết quả
                </button>
              </div>
            </div>

            <div className="disclaimer">
              ⚠️ Kết quả chỉ mang tính mô phỏng tham khảo, không phải tư vấn tài
              chính, đầu tư hoặc tín dụng chính thức.
            </div>

            <div className="actions">
              <button className="secondary-btn" onClick={() => setStep(3)}>
                Chỉnh dữ liệu
              </button>
              <button className="primary-btn" onClick={() => setStep(1)}>
                Làm lại demo
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;