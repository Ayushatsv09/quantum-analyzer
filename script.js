// --- DOM Elements ---
const eqInput = document.getElementById("equation-input");
const keyboard = document.getElementById("keyboard");
const calcBtn = document.getElementById("calculate-btn");
const probBtn = document.getElementById("prob-btn");

// Global variables to store our math
let N = 1; // Normalization constant
let compiledFunc = null;
let currentChart = null;

// --- Keyboard Logic ---
keyboard.addEventListener("click", (e) => {
  if (e.target.tagName === "BUTTON") {
    const val = e.target.innerText;
    eqInput.value += val;
    eqInput.focus();
  }
});

// --- Numerical Integration (Simpson's 1/3 Rule) ---
function integrate(func, a, b, n = 2000) {
  if (n % 2 !== 0) n++; 
  const h = (b - a) / n;
  let sum = func(a) + func(b);
  for (let i = 1; i < n; i += 2) sum += 4 * func(a + i * h);
  for (let i = 2; i < n - 1; i += 2) sum += 2 * func(a + i * h);
  return (h / 3) * sum;
}

// Evaluate the math.js compiled function safely
function f(x) {
  try { return compiledFunc.evaluate({ x: x }); } 
  catch (e) { return 0; }
}

// Function to update MathJax typesetting
function renderMath() {
  if (window.MathJax) {
    MathJax.typesetPromise();
  }
}

// --- Main Calculation (Section 1 & 4) ---
calcBtn.addEventListener("click", () => {
  const eqString = eqInput.value;
  const xMin = parseFloat(document.getElementById("x-min").value);
  const xMax = parseFloat(document.getElementById("x-max").value);

  try {
    // Compile the text into a mathematical function
    compiledFunc = math.compile(eqString);

    // 1. Calculate Normalization Constant (N)
    // Integral of |f(x)|^2 dx
    const unnormalizedArea = integrate((x) => Math.pow(f(x), 2), xMin, xMax);
    N = Math.sqrt(1 / unnormalizedArea);

    // Show Section 1 Results (Step-by-step formatting)
    document.getElementById("normalization-result").classList.remove("hidden");
    
    document.getElementById("step-1").innerHTML = 
      `1. Set up the condition: \\( \\int_{${xMin}}^{${xMax}} |A \\cdot f(x)|^2 dx = 1 \\)`;
      
    document.getElementById("step-2").innerHTML = 
      `2. Integrate unnormalized function: \\( \\int_{${xMin}}^{${xMax}} (${eqString})^2 dx \\approx ${unnormalizedArea.toFixed(4)} \\)`;
      
    document.getElementById("step-3").innerHTML = 
      `3. Solve for constant: \\( A = \\sqrt{\\frac{1}{${unnormalizedArea.toFixed(4)}}} \\mathbf{= ${N.toFixed(4)}} \\)<br><br>
       <strong>Normalized Wavefunction:</strong> \\( \\Psi(x) = ${N.toFixed(4)} \\cdot (${eqString}) \\)`;

    // 2. Calculate Expectation Values
    // <x> = integral x * |N*f(x)|^2 dx
    const expX = integrate((x) => x * Math.pow(N * f(x), 2), xMin, xMax);
    
    // <x^2> = integral x^2 * |N*f(x)|^2 dx
    const expX2 = integrate((x) => x * x * Math.pow(N * f(x), 2), xMin, xMax);
    
    // Uncertainty Delta x = sqrt(<x^2> - <x>^2)
    const uncertaintyX = Math.sqrt(expX2 - Math.pow(expX, 2));

    document.getElementById("exp-x").innerHTML = `<strong>Expected Position \\(\\langle x \\rangle\\):</strong> ${expX.toFixed(4)}`;
    document.getElementById("exp-x2").innerHTML = `<strong>Expected \\(\\langle x^2 \\rangle\\):</strong> ${expX2.toFixed(4)}`;
    document.getElementById("uncertainty-x").innerHTML = `<strong>Uncertainty \\(\\Delta x\\):</strong> ${uncertaintyX.toFixed(4)}`;

    // Unhide other sections
    document.getElementById("prob-section").classList.remove("hidden");
    document.getElementById("graph-section").classList.remove("hidden");
    document.getElementById("exp-section").classList.remove("hidden");

    renderMath(); // Format the LaTeX
    drawGraph(xMin, xMax); // Draw the graph

  } catch (error) {
    alert("Invalid equation! Please check your math syntax.");
  }
});

// --- Probability Calculation (Section 2) ---
probBtn.addEventListener("click", () => {
  const pMin = parseFloat(document.getElementById("p-min").value);
  const pMax = parseFloat(document.getElementById("p-max").value);

  // Integrate |N * f(x)|^2 from pMin to pMax
  const probability = integrate((x) => Math.pow(N * f(x), 2), pMin, pMax);
  const percentage = (probability * 100).toFixed(2);

  document.getElementById("probability-result").classList.remove("hidden");
  document.getElementById("prob-text").innerHTML = 
    `\\( P(${pMin} \\leq x \\leq ${pMax}) = \\int_{${pMin}}^{${pMax}} |\\Psi(x)|^2 dx \\approx \\mathbf{${probability.toFixed(4)}} \\) <strong>(${percentage}%)</strong>`;
  
  renderMath();
});

// --- Chart.js Graphing (Section 3) ---
function drawGraph(xMin, xMax) {
  const ctx = document.getElementById("canvas").getContext("2d");
  
  // Create data points
  const labels = [];
  const waveData = [];
  const probData = [];
  
  const step = (xMax - xMin) / 200; // 200 points for smooth line
  for (let x = xMin; x <= xMax; x += step) {
    labels.push(x.toFixed(2));
    const psi = N * f(x);
    waveData.push(psi);
    probData.push(psi * psi); // Probability density
  }

  // Destroy old chart if it exists
  if (currentChart) currentChart.destroy();

  currentChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Wavefunction Ψ(x)',
          data: waveData,
          borderColor: '#2980b9',
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.4
        },
        {
          label: 'Probability Density |Ψ(x)|²',
          data: probData,
          borderColor: '#c0392b',
          backgroundColor: 'rgba(192, 57, 43, 0.2)',
          borderWidth: 2,
          pointRadius: 0,
          fill: true,
          tension: 0.4
        }
      ]
    },
    options: {
      responsive: true,
      scales: {
        x: { title: { display: true, text: 'Position (x)' } },
        y: { title: { display: true, text: 'Amplitude / Probability' } }
      }
    }
  });
}