document.addEventListener('DOMContentLoaded', () => {
    const fileInput = document.getElementById('csv-files');
    const fileStatusContainer = document.getElementById('file-status');
    const chartsContainer = document.getElementById('charts-container');

    const uploadedFiles = {};

    fileInput.addEventListener('change', (event) => {
        const files = event.target.files;
        if (files.length === 0) {
            return;
        }

        // Clear previous stats
        fileStatusContainer.innerHTML = '';
        chartsContainer.innerHTML = '';

        Array.from(files).forEach(file => {
            parseCsv(file);
        });
    });

    function parseCsv(file) {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
                const fileName = file.name;
                uploadedFiles[fileName] = {
                    data: results.data,
                    meta: results.meta,
                };
                updateFileStatus(fileName, true);
                processData();
            },
            error: (error) => {
                updateFileStatus(file.name, false);
                console.error(`Error parsing ${file.name}:`, error);
            }
        });
    }

    function updateFileStatus(fileName, isLoaded) {
        const statusIndicator = document.createElement('div');
        statusIndicator.classList.add('file-status-indicator');

        const statusText = document.createElement('span');
        statusText.textContent = fileName;

        const checkmark = document.createElement('span');
        checkmark.textContent = isLoaded ? ' ✔' : ' ❌';
        checkmark.style.color = isLoaded ? 'green' : 'red';

        statusIndicator.appendChild(statusText);
        statusIndicator.appendChild(checkmark);
        fileStatusContainer.appendChild(statusIndicator);
    }

    function processData() {
        // Clear previous charts before redrawing
        chartsContainer.innerHTML = '';

        // Prioritize 'vehiculos.csv' for processing
        if (uploadedFiles['vehiculos.csv']) {
            processVehiculosData(uploadedFiles['vehiculos.csv'].data);
        } else {
            const placeholder = document.createElement('p');
            placeholder.textContent = 'Por favor, carga el archivo vehiculos.csv para ver las estadísticas.';
            chartsContainer.appendChild(placeholder);
        }
    }

    function processVehiculosData(data) {
        // Clear previous content
        chartsContainer.innerHTML = '';

        // Calculate statistics
        const vehiclesPerFolio = calculateVehiclesPerFolio(data);
        const vehiclesByModalidad = calculateVehiclesByModalidad(data);
        const vehicleAges = calculateVehicleAgesAndExpirations(data);

        // For now, log to console to verify
        console.log('Vehicles per Folio:', vehiclesPerFolio);
        console.log('Vehicles by Modalidad:', vehiclesByModalidad);
        console.log('Vehicle Ages & Expirations:', vehicleAges);

        // Display visualizations
        displayModalidadChart(vehiclesByModalidad);
        displayExpiringTable(vehicleAges.expiring);
    }

    function calculateVehiclesPerFolio(data) {
        const counts = {};
        data.forEach(row => {
            const folio = row['Folio'];
            if (folio) {
                counts[folio] = (counts[folio] || 0) + 1;
            }
        });
        return counts;
    }

    function calculateVehiclesByModalidad(data) {
        const counts = {};
        data.forEach(row => {
            const modalidad = row['Modalidad'] || 'No especificada';
            counts[modalidad] = (counts[modalidad] || 0) + 1;
        });
        return counts;
    }

    function calculateVehicleAgesAndExpirations(data) {
        const currentYear = new Date().getFullYear();
        const ageData = {
            ages: [],
            expiring: []
        };

        data.forEach(row => {
            const manufacturingYear = parseInt(row['Año Fabricación'], 10);
            if (!isNaN(manufacturingYear)) {
                const age = currentYear - manufacturingYear;
                ageData.ages.push({ ppu: row['PPU'], age: age });
                if (age >= 18) {
                    ageData.expiring.push({ ppu: row['PPU'], age: age, year: manufacturingYear });
                }
            }
        });

        return ageData;
    }

    function displayModalidadChart(modalidadData) {
        const container = createChartContainer('Vehículos por Modalidad');
        const canvas = document.createElement('canvas');
        container.appendChild(canvas);

        new Chart(canvas, {
            type: 'bar',
            data: {
                labels: Object.keys(modalidadData),
                datasets: [{
                    label: 'Número de Vehículos',
                    data: Object.values(modalidadData),
                    backgroundColor: 'rgba(0, 90, 156, 0.7)',
                    borderColor: 'rgba(0, 90, 156, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                scales: {
                    y: {
                        beginAtZero: true
                    }
                },
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    function displayExpiringTable(expiringData) {
        const container = createChartContainer('Vehículos que Vencen (18+ años)');
        if (expiringData.length === 0) {
            container.innerHTML += '<p>No hay vehículos que venzan pronto.</p>';
            return;
        }

        const table = document.createElement('table');
        table.innerHTML = `
            <thead>
                <tr>
                    <th>PPU</th>
                    <th>Año Fabricación</th>
                    <th>Edad</th>
                </tr>
            </thead>
            <tbody>
                ${expiringData.map(v => `
                    <tr>
                        <td>${v.ppu}</td>
                        <td>${v.year}</td>
                        <td>${v.age}</td>
                    </tr>
                `).join('')}
            </tbody>
        `;
        container.appendChild(table);
    }

    function createChartContainer(title) {
        const container = document.createElement('div');
        container.classList.add('chart-item');
        container.innerHTML = `<h3>${title}</h3>`;
        chartsContainer.appendChild(container);
        return container;
    }
});