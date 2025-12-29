/**
 * Infrastructure Application Information Portal
 * Main Application Logic
 * 
 * Features:
 * - CSV to JSON conversion with robust parsing
 * - Real-time search and filtering
 * - Interactive dashboard with statistics
 * - Error handling and validation
 * - Responsive design support
 */

// ============================================================================
// CONFIGURATION & CONSTANTS
// ============================================================================

const CONFIG = {
    CSV_FILE: 'app-data.csv',
    DEBOUNCE_DELAY: 300, // ms for search debouncing
    ENVIRONMENTS: {
        PROD: { color: 'emerald', label: 'PROD' },
        STAGING: { color: 'amber', label: 'STAGING' },
        DEV: { color: 'gray', label: 'DEV' }
    }
};

// ============================================================================
// STATE MANAGEMENT
// ============================================================================

const AppState = {
    data: [],
    filteredData: [],
    currentApp: null,
    searchQuery: '',
    environmentFilter: 'all',
    
    /**
     * Initialize state
     */
    init() {
        this.data = [];
        this.filteredData = [];
        this.currentApp = null;
        this.searchQuery = '';
        this.environmentFilter = 'all';
    },
    
    /**
     * Update filtered data based on search and environment filter
     */
    updateFilteredData() {
        let filtered = [...this.data];
        
        // Apply environment filter - check Environment field or Machine Type field
        if (this.environmentFilter !== 'all') {
            filtered = filtered.filter(app => {
                // Check Environment field first, then Machine Type field
                const env = app.Environment || app['Machine Type'] || '';
                return env === this.environmentFilter;
            });
        }
        
        // Apply search filter
        if (this.searchQuery.trim()) {
            const query = this.searchQuery.toLowerCase().trim();
            filtered = filtered.filter(app => 
                this.matchesSearch(app, query)
            );
        }
        
        this.filteredData = filtered;
        return filtered;
    },
    
    /**
     * Check if app matches search query
     */
    matchesSearch(app, query) {
        if (!query || !query.trim()) return true;
        
        const searchableFields = [
            app['Application Name'],
            app['VM IP'] || app['IP Address'],
            app.Hostname,
            app['Owner Details'] || app['Owner Team'],
            app['Support Details'] || app['Support Contact'],
            app['Machine Type'],
            app.Services
        ];
        
        const lowerQuery = query.toLowerCase().trim();
        
        return searchableFields.some(field => {
            if (!field) return false;
            return String(field).toLowerCase().includes(lowerQuery);
        });
    }
};

// ============================================================================
// CSV PARSING & DATA LOADING
// ============================================================================

/**
 * Enhanced CSV to JSON converter with robust error handling
 * Handles: quoted values, commas in values, empty lines, malformed data
 * 
 * @param {string} csvText - Raw CSV text content
 * @returns {Array<Object>} Array of application objects
 */
function csvToJSON(csvText) {
    if (!csvText || typeof csvText !== 'string') {
        throw new Error('Invalid CSV data: empty or not a string');
    }
    
    const lines = csvText.trim().split('\n').filter(line => line.trim());
    
    if (lines.length < 2) {
        throw new Error('CSV file must contain at least a header and one data row');
    }
    
    // Parse headers
    const headers = parseCSVLine(lines[0]).map(h => h.trim());
    
    if (headers.length === 0) {
        throw new Error('CSV file must contain headers');
    }
    
    // Validate required headers - updated for new CSV structure
    const requiredHeaders = ['Application Name'];
    const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));
    if (missingHeaders.length > 0) {
        throw new Error(`Missing required headers: ${missingHeaders.join(', ')}`);
    }
    
    const jsonData = [];
    const errors = [];
    
    // Parse data rows
    for (let i = 1; i < lines.length; i++) {
        try {
            const values = parseCSVLine(lines[i]);
            
            if (values.length !== headers.length) {
                errors.push(`Row ${i + 1}: Expected ${headers.length} columns, got ${values.length}`);
                continue;
            }
            
            const obj = {};
            headers.forEach((header, index) => {
                obj[header] = values[index]?.trim() || '';
            });
            
            // Validate required fields
            if (!obj['Application Name']) {
                errors.push(`Row ${i + 1}: Missing required field: Application Name`);
                continue;
            }
            
            jsonData.push(obj);
        } catch (error) {
            errors.push(`Row ${i + 1}: ${error.message}`);
        }
    }
    
    if (errors.length > 0) {
        console.warn('CSV parsing warnings:', errors);
    }
    
    if (jsonData.length === 0) {
        throw new Error('No valid data rows found in CSV file');
    }
    
    return jsonData;
}

/**
 * Parse a single CSV line, handling quoted values with commas
 * 
 * @param {string} line - CSV line to parse
 * @returns {Array<string>} Array of parsed values
 */
function parseCSVLine(line) {
    const values = [];
    let currentValue = '';
    let inQuotes = false;
    let i = 0;
    
    while (i < line.length) {
        const char = line[i];
        const nextChar = line[i + 1];
        
        if (char === '"') {
            if (inQuotes && nextChar === '"') {
                // Escaped quote
                currentValue += '"';
                i += 2;
            } else {
                // Toggle quote state
                inQuotes = !inQuotes;
                i++;
            }
        } else if (char === ',' && !inQuotes) {
            // Field separator
            values.push(currentValue);
            currentValue = '';
            i++;
        } else {
            currentValue += char;
            i++;
        }
    }
    
    // Add last value
    values.push(currentValue);
    
    return values;
}

/**
 * Load CSV data from file
 * 
 * @returns {Promise<Array>} Promise resolving to application data array
 */
async function loadCSVData() {
    try {
        showLoading(true);
        hideError();
        
        const response = await fetch(CONFIG.CSV_FILE);
        
        if (!response.ok) {
            throw new Error(`Failed to load CSV: ${response.status} ${response.statusText}`);
        }
        
        const csvText = await response.text();
        
        if (!csvText || csvText.trim().length === 0) {
            throw new Error('CSV file is empty');
        }
        
        const data = csvToJSON(csvText);
        
        AppState.data = data;
        AppState.updateFilteredData();
        
        console.log(`✓ Loaded ${data.length} applications from CSV`);
        
        return data;
    } catch (error) {
        console.error('Error loading CSV data:', error);
        showError(`Failed to load data: ${error.message}`);
        return [];
    } finally {
        showLoading(false);
    }
}

// ============================================================================
// UI UPDATES & RENDERING
// ============================================================================

/**
 * Display application details in the main card
 * Handles both single and multiple instances of the same application name
 * 
 * @param {Object} app - Application object to display (or first instance if multiple)
 * @param {Array} allInstances - All instances with the same application name
 */
function displayApplicationDetails(app, allInstances = null) {
    if (!app) {
        console.error('❌ No app data provided to displayApplicationDetails');
        return;
    }
    
    try {
        const appName = app['Application Name'] || 'Unknown';
        
        // Find all instances with the same application name
        const instances = allInstances || AppState.data.filter(a => 
            a['Application Name'] === appName
        );
        
        // Update header
        updateElement('app-name', appName);
        
        // Handle Application ID if it exists, otherwise hide it
        const appIdElement = document.getElementById('app-id');
        if (appIdElement) {
            if (app['Application ID']) {
                appIdElement.textContent = `ID: ${app['Application ID']}`;
                appIdElement.style.display = '';
            } else {
                appIdElement.style.display = 'none';
            }
        }
        
        // Filter instances by current environment filter if active
        let filteredInstances = instances;
        if (AppState.environmentFilter !== 'all') {
            filteredInstances = instances.filter(instance => {
                const env = instance.Environment || instance['Machine Type'] || '';
                return env === AppState.environmentFilter;
            });
        }
        
        // If multiple instances (after filtering), show tabs/accordion view
        if (filteredInstances.length > 1) {
            displayMultipleInstances(filteredInstances, filteredInstances[0]);
        } else if (filteredInstances.length === 1) {
            // Single instance - show normal view
            displaySingleInstance(filteredInstances[0]);
        } else {
            // No instances match the filter
            displaySingleInstance(app); // Show the original app for reference
            const indicator = document.getElementById('multiple-instances-indicator');
            if (indicator) {
                indicator.innerHTML = `
                    <div class="flex items-center gap-2 text-amber-700">
                        <span class="material-symbols-outlined text-sm">warning</span>
                        <span class="text-sm">No instances match the selected environment filter</span>
                    </div>
                `;
                indicator.classList.remove('hidden');
            }
        }
        
        AppState.currentApp = app;
        highlightActiveListItem(app);
        
    } catch (error) {
        console.error('Error displaying application details:', error);
        showError(`Failed to display application: ${error.message}`);
    }
}

/**
 * Display single instance view
 * 
 * @param {Object} app - Application object to display
 */
function displaySingleInstance(app) {
    // Hide multiple instances view
    const multipleView = document.getElementById('multiple-instances-view');
    const singleView = document.getElementById('single-instance-view');
    const indicator = document.getElementById('multiple-instances-indicator');
    
    if (multipleView) multipleView.classList.add('hidden');
    if (singleView) singleView.classList.remove('hidden');
    if (indicator) indicator.classList.add('hidden');
    
        // Update environment badge - check Environment field or Machine Type field
        const env = app.Environment || app['Machine Type'] || '';
        if (env && ['PROD', 'STAGING', 'DEV'].includes(env)) {
            updateEnvironmentBadge(env);
        } else {
            const envBadge = document.getElementById('app-environment-badge');
            if (envBadge) {
                envBadge.style.display = 'none';
            }
        }
    
    // Update infrastructure fields - support both old and new field names
    const ipAddress = app['VM IP'] || app['IP Address'] || '-';
    updateElement('app-ip-address', ipAddress);
    updateElement('app-machine-type', app['Machine Type'] || '-');
    updateElement('app-hostname', app.Hostname || '-');
    
    // Update operations fields - support both old and new field names
    updateServices(app.Services || '');
    const ownerTeam = app['Owner Details'] || app['Owner Team'] || '-';
    updateElement('app-owner-team', ownerTeam);
    
    const supportContact = app['Support Details'] || app['Support Contact'] || '#';
    const supportElement = document.getElementById('app-support-contact');
    if (supportElement) {
        supportElement.textContent = supportContact;
        supportElement.href = supportContact.includes('@') ? `mailto:${supportContact}` : '#';
    }
}

/**
 * Display multiple instances view with tabs/accordion
 * 
 * @param {Array} instances - All instances with the same application name
 * @param {Object} defaultInstance - Default instance to show first
 */
function displayMultipleInstances(instances, defaultInstance) {
    // Hide single instance view
    const singleView = document.getElementById('single-instance-view');
    const multipleView = document.getElementById('multiple-instances-view');
    const indicator = document.getElementById('multiple-instances-indicator');
    const instanceCount = document.getElementById('instance-count');
    const instanceTabs = document.getElementById('instance-tabs');
    
    if (singleView) singleView.classList.add('hidden');
    if (multipleView) multipleView.classList.remove('hidden');
    if (indicator) indicator.classList.remove('hidden');
    
    // Update instance count - show filtered count and total if filter is active
    if (instanceCount) {
        const totalInstances = AppState.data.filter(a => 
            a['Application Name'] === (instances[0]?.['Application Name'] || '')
        ).length;
        
        if (AppState.environmentFilter !== 'all' && instances.length < totalInstances) {
            instanceCount.textContent = `${instances.length} of ${totalInstances}`;
        } else {
            instanceCount.textContent = instances.length;
        }
    }
    
    // Create tabs for instances
    if (instanceTabs) {
        // Get all instances (not filtered) to maintain correct indexing
        const appName = instances[0]?.['Application Name'] || '';
        const allInstances = AppState.data.filter(a => a['Application Name'] === appName);
        
        instanceTabs.innerHTML = instances.map((instance, filteredIndex) => {
            const ip = instance['VM IP'] || instance['IP Address'] || 'N/A';
            const env = instance.Environment || instance['Machine Type'] || '';
            const isActive = instance === defaultInstance || filteredIndex === 0;
            
            // Find the original index in allInstances
            const originalIndex = allInstances.findIndex(inst => 
                inst['VM IP'] === instance['VM IP'] && 
                inst.Hostname === instance.Hostname
            );
            
            return `
                <button class="instance-tab px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                    isActive ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }" 
                data-instance-index="${originalIndex >= 0 ? originalIndex : filteredIndex}"
                onclick="switchInstance(${originalIndex >= 0 ? originalIndex : filteredIndex}, '${escapeHtml(appName)}')">
                    Instance ${filteredIndex + 1} (${ip}) ${env ? `[${env}]` : ''}
                </button>
            `;
        }).join('');
    }
    
    // Create accordion view for all instances
    if (multipleView) {
        multipleView.innerHTML = instances.map((instance, index) => {
            const ipAddress = instance['VM IP'] || instance['IP Address'] || '-';
            const hostname = instance.Hostname || '-';
            const machineType = instance['Machine Type'] || '-';
            const services = instance.Services || '';
            const ownerTeam = instance['Owner Details'] || instance['Owner Team'] || '-';
            const supportContact = instance['Support Details'] || instance['Support Contact'] || '#';
            const isExpanded = index === 0;
            
            return `
                <div class="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                    <button class="instance-accordion-header w-full px-4 py-3 flex items-center justify-between hover:bg-gray-100 transition-colors" 
                            onclick="toggleInstance(${index})">
                        <div class="flex items-center gap-3">
                            <span class="material-symbols-outlined text-accent">dns</span>
                            <div class="text-left">
                                <p class="font-semibold text-sm text-gray-900">Instance ${index + 1}</p>
                                <p class="text-xs text-gray-500">IP: ${escapeHtml(ipAddress)} · Hostname: ${escapeHtml(hostname)}</p>
                            </div>
                        </div>
                        <span class="material-symbols-outlined text-gray-400 instance-arrow transition-transform ${isExpanded ? 'rotate-180' : ''}">
                            expand_more
                        </span>
                    </button>
                    <div class="instance-content ${isExpanded ? '' : 'hidden'}">
                        <div class="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                            <!-- Infrastructure -->
                            <div class="space-y-4">
                                <h5 class="text-xs font-bold uppercase text-gray-400">Infrastructure</h5>
                                <div class="space-y-3">
                                    <div>
                                        <p class="text-xs text-gray-500 mb-1">VM IP Address</p>
                                        <p class="text-sm font-semibold text-gray-900">${escapeHtml(ipAddress)}</p>
                                    </div>
                                    <div>
                                        <p class="text-xs text-gray-500 mb-1">Machine Type</p>
                                        <p class="text-sm font-semibold text-gray-900">${escapeHtml(machineType)}</p>
                                    </div>
                                    <div>
                                        <p class="text-xs text-gray-500 mb-1">Hostname</p>
                                        <p class="text-sm font-semibold text-gray-900 font-mono bg-white px-2 py-1 rounded border">${escapeHtml(hostname)}</p>
                                    </div>
                                </div>
                            </div>
                            <!-- Operations -->
                            <div class="space-y-4">
                                <h5 class="text-xs font-bold uppercase text-gray-400">Operations</h5>
                                <div class="space-y-3">
                                    <div>
                                        <p class="text-xs text-gray-500 mb-1">Services</p>
                                        <div class="flex flex-wrap gap-1">
                                            ${services.split(',').map(s => s.trim()).filter(s => s).map(service => 
                                                `<span class="inline-flex items-center rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-700">${escapeHtml(service)}</span>`
                                            ).join('')}
                                        </div>
                                    </div>
                                    <div>
                                        <p class="text-xs text-gray-500 mb-1">Owner</p>
                                        <p class="text-sm font-semibold text-gray-900">${escapeHtml(ownerTeam)}</p>
                                    </div>
                                    <div>
                                        <p class="text-xs text-gray-500 mb-1">Support</p>
                                        <a href="${supportContact.includes('@') ? `mailto:${supportContact}` : '#'}" 
                                           class="text-sm font-semibold text-primary hover:text-accent underline">
                                            ${escapeHtml(supportContact)}
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    // Update environment badge if available - check Environment or Machine Type
    if (defaultInstance) {
        const env = defaultInstance.Environment || defaultInstance['Machine Type'] || '';
        if (env && ['PROD', 'STAGING', 'DEV'].includes(env)) {
            updateEnvironmentBadge(env);
        }
    }
}

/**
 * Switch between instances (for tab view)
 * 
 * @param {number} index - Instance index
 * @param {string} appName - Application name
 */
function switchInstance(index, appName) {
    // Get all instances from full data
    const allInstances = AppState.data.filter(a => a['Application Name'] === appName);
    
    // Filter by environment if filter is active
    let instances = allInstances;
    if (AppState.environmentFilter !== 'all') {
        instances = allInstances.filter(inst => {
            const env = inst.Environment || inst['Machine Type'] || '';
            return env === AppState.environmentFilter;
        });
    }
    
    // Find the instance in the filtered list that corresponds to the original index
    const targetInstance = allInstances[index];
    if (!targetInstance) return;
    
    // Check if target instance matches current filter
    if (AppState.environmentFilter !== 'all') {
        const env = targetInstance.Environment || targetInstance['Machine Type'] || '';
        if (env !== AppState.environmentFilter) {
            // Instance doesn't match filter, re-display with filter
            displayApplicationDetails(targetInstance, allInstances);
            return;
        }
    }
    
    // Find the filtered index
    const filteredIndex = instances.findIndex(inst => 
        inst['VM IP'] === targetInstance['VM IP'] && 
        inst.Hostname === targetInstance.Hostname
    );
    
    if (filteredIndex >= 0 && instances[filteredIndex]) {
        // Update tab active state
        document.querySelectorAll('.instance-tab').forEach((tab) => {
            const tabIndex = parseInt(tab.dataset.instanceIndex);
            if (tabIndex === index) {
                tab.classList.add('bg-primary', 'text-white');
                tab.classList.remove('bg-gray-100', 'text-gray-700');
            } else {
                tab.classList.remove('bg-primary', 'text-white');
                tab.classList.add('bg-gray-100', 'text-gray-700');
            }
        });
        
        // Update accordion to show selected instance
        document.querySelectorAll('.instance-content').forEach((content, i) => {
            if (i === filteredIndex) {
                content.classList.remove('hidden');
                const arrow = content.parentElement.querySelector('.instance-arrow');
                if (arrow) arrow.classList.add('rotate-180');
            } else {
                content.classList.add('hidden');
                const arrow = content.parentElement.querySelector('.instance-arrow');
                if (arrow) arrow.classList.remove('rotate-180');
            }
        });
        
        AppState.currentApp = instances[filteredIndex];
    }
}

/**
 * Toggle instance accordion
 * 
 * @param {number} index - Instance index
 */
function toggleInstance(index) {
    const contents = document.querySelectorAll('.instance-content');
    const arrows = document.querySelectorAll('.instance-arrow');
    
    if (contents[index]) {
        const isHidden = contents[index].classList.contains('hidden');
        
        // Close all others
        contents.forEach((content, i) => {
            if (i !== index) {
                content.classList.add('hidden');
                arrows[i].classList.remove('rotate-180');
            }
        });
        
        // Toggle current
        if (isHidden) {
            contents[index].classList.remove('hidden');
            arrows[index].classList.add('rotate-180');
        } else {
            contents[index].classList.add('hidden');
            arrows[index].classList.remove('rotate-180');
        }
    }
}

// Make functions globally available for onclick handlers
window.switchInstance = switchInstance;
window.toggleInstance = toggleInstance;

/**
 * Update a DOM element by ID
 * 
 * @param {string} id - Element ID
 * @param {string} content - Content to set
 */
function updateElement(id, content) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = content;
    } else {
        console.warn(`Element with ID '${id}' not found`);
    }
}

/**
 * Update environment badge with appropriate styling
 * 
 * @param {string} environment - Environment value (PROD, STAGING, DEV)
 */
function updateEnvironmentBadge(environment) {
    const badge = document.getElementById('app-environment-badge');
    if (!badge) return;
    
    const envConfig = CONFIG.ENVIRONMENTS[environment] || CONFIG.ENVIRONMENTS.DEV;
    const color = envConfig.color;
    
    badge.className = `inline-flex items-center gap-1.5 rounded-full bg-${color}-50 px-3 py-1 text-sm font-bold text-${color}-700 ring-1 ring-inset ring-${color}-600/20`;
    badge.innerHTML = `
        <span class="h-2 w-2 rounded-full bg-${color}-600"></span>
        ${environment || 'UNKNOWN'}
    `;
}

/**
 * Update services display
 * 
 * @param {string} servicesString - Comma-separated services string
 */
function updateServices(servicesString) {
    const container = document.getElementById('app-services');
    if (!container) return;
    
    if (!servicesString || servicesString.trim() === '') {
        container.innerHTML = '<span class="text-xs text-gray-400">No services</span>';
        return;
    }
    
    const services = servicesString.split(',').map(s => s.trim()).filter(s => s);
    
    container.innerHTML = services.map(service => 
        `<span class="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">${service}</span>`
    ).join('');
}

/**
 * Populate application list in sidebar
 * 
 * @param {Array} apps - Array of application objects to display
 */
function populateApplicationList(apps = AppState.filteredData) {
    const container = document.getElementById('app-list-container');
    if (!container) {
        console.error('Application list container not found');
        return;
    }
    
    if (!apps || apps.length === 0) {
        container.innerHTML = `
            <div class="p-4 text-center text-gray-400 text-sm">
                <span class="material-symbols-outlined text-4xl mb-2 block">search_off</span>
                No applications found
            </div>
        `;
        return;
    }
    
    container.innerHTML = apps.map(app => createApplicationListItem(app)).join('');
    
    // Attach click handlers - use Application Name as identifier if ID doesn't exist
    container.querySelectorAll('.app-list-item').forEach(item => {
        const appName = item.dataset.appName;
        // Always get all instances from full data, not just filtered
        const matchingApps = AppState.data.filter(a => a['Application Name'] === appName);
        if (matchingApps.length > 0) {
            item.addEventListener('click', () => {
                // Show all instances if multiple exist
                displayApplicationDetails(matchingApps[0], matchingApps);
            });
        }
    });
}

/**
 * Create HTML for a single application list item
 * 
 * @param {Object} app - Application object
 * @returns {string} HTML string
 */
function createApplicationListItem(app) {
    // Support both old and new field names - check Environment or Machine Type
    const env = app.Environment || app['Machine Type'] || 'DEV';
    const envConfig = CONFIG.ENVIRONMENTS[env] || CONFIG.ENVIRONMENTS.DEV;
    const color = envConfig.color;
    
    const ipAddress = app['VM IP'] || app['IP Address'] || '-';
    const ownerTeam = app['Owner Details'] || app['Owner Team'] || '-';
    const appName = app['Application Name'];
    
    const isActive = AppState.currentApp && 
                    AppState.currentApp['Application Name'] === appName;
    
    const activeClass = isActive ? 'bg-primary/5 border-primary/20' : '';
    const textClass = isActive ? 'text-primary' : 'text-gray-800 group-hover:text-primary';
    
    // Show environment badge if it's a valid environment value
    const envBadge = (env && ['PROD', 'STAGING', 'DEV'].includes(env)) ? 
        `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-${color}-100 text-${color}-700 ml-2 shrink-0">${env}</span>` : 
        '';
    
    return `
        <div class="app-list-item p-3 rounded-lg hover:bg-gray-50 cursor-pointer border border-transparent hover:border-gray-200 transition-all group ${activeClass}" 
             data-app-name="${escapeHtml(appName)}">
            <div class="flex justify-between items-start">
                <div class="flex-1 min-w-0">
                    <p class="font-bold text-sm ${textClass} transition-colors truncate">${escapeHtml(appName)}</p>
                    <p class="text-xs text-gray-500 mt-0.5 truncate">${escapeHtml(ipAddress)} · ${escapeHtml(ownerTeam)}</p>
                </div>
                ${envBadge}
            </div>
        </div>
    `;
}

/**
 * Highlight active item in sidebar list
 * 
 * @param {Object} app - Active application object
 */
function highlightActiveListItem(app) {
    const items = document.querySelectorAll('.app-list-item');
    items.forEach(item => {
        item.classList.remove('bg-primary/5', 'border-primary/20');
        const appName = item.dataset.appName;
        if (appName === app['Application Name']) {
            item.classList.add('bg-primary/5', 'border-primary/20');
        }
    });
}

/**
 * Update statistics panel
 */
function updateStatistics() {
    const total = AppState.data.length;
    const filtered = AppState.filteredData.length;
    
    updateElement('stat-total-apps', total);
    
    // Update filtered info
    const filteredInfo = document.getElementById('stat-filtered-info');
    if (filteredInfo) {
        if (filtered < total) {
            filteredInfo.textContent = `${filtered} of ${total} shown`;
            filteredInfo.classList.remove('text-gray-400');
            filteredInfo.classList.add('text-blue-600', 'font-medium');
        } else {
            filteredInfo.textContent = 'All applications';
            filteredInfo.classList.remove('text-blue-600', 'font-medium');
            filteredInfo.classList.add('text-gray-400');
        }
    }
    
    // Count by environment - check Environment field or Machine Type field
    const envCounts = {
        PROD: 0,
        STAGING: 0,
        DEV: 0
    };
    
    AppState.data.forEach(app => {
        // Check Environment field first, then Machine Type field
        const env = app.Environment || app['Machine Type'] || '';
        if (env && envCounts.hasOwnProperty(env)) {
            envCounts[env]++;
        }
    });
    
    updateElement('stat-prod', envCounts.PROD);
    updateElement('stat-staging', envCounts.STAGING);
    updateElement('stat-dev', envCounts.DEV);
    
    // Show environment stats section if we have environment data
    const envStatsSection = document.getElementById('stat-environments');
    if (envStatsSection) {
        const hasEnvData = AppState.data.some(app => {
            const env = app.Environment || app['Machine Type'] || '';
            return ['PROD', 'STAGING', 'DEV'].includes(env);
        });
        if (!hasEnvData) {
            envStatsSection.parentElement.style.display = 'none';
        } else {
            envStatsSection.parentElement.style.display = '';
        }
    }
}

// ============================================================================
// SEARCH & FILTERING
// ============================================================================

/**
 * Perform search with debouncing
 */
let searchTimeout;
function performSearch() {
    clearTimeout(searchTimeout);
    
    searchTimeout = setTimeout(() => {
        const searchInput = document.getElementById('search-input');
        if (!searchInput) return;
        
        const query = searchInput.value.trim();
        AppState.searchQuery = query;
        
        console.log('🔍 Performing search:', query);
        console.log('📊 Total data:', AppState.data.length);
        
        AppState.updateFilteredData();
        
        console.log('✅ Filtered data:', AppState.filteredData.length);
        console.log('🔍 Filtered results:', AppState.filteredData);
        
        // Update UI
        updateSearchResultsCount();
        populateApplicationList();
        updateStatistics();
        
        // Display first result if available - check for multiple instances
        if (AppState.filteredData.length > 0) {
            const firstApp = AppState.filteredData[0];
            const appName = firstApp['Application Name'];
            // Get all instances from full data, not just filtered results
            const allInstances = AppState.data.filter(a => a['Application Name'] === appName);
            displayApplicationDetails(firstApp, allInstances);
        } else if (query) {
            // Show no results message
            const container = document.getElementById('app-list-container');
            if (container) {
                container.innerHTML = `
                    <div class="p-4 text-center text-gray-400 text-sm">
                        <span class="material-symbols-outlined text-4xl mb-2 block">search_off</span>
                        No applications found matching "${escapeHtml(query)}"
                    </div>
                `;
            }
            // Clear application details
            const detailsCard = document.getElementById('app-details-card');
            if (detailsCard) {
                updateElement('app-name', 'No results');
                updateElement('app-ip-address', '-');
                updateElement('app-machine-type', '-');
                updateElement('app-hostname', '-');
                updateElement('app-owner-team', '-');
                const supportElement = document.getElementById('app-support-contact');
                if (supportElement) {
                    supportElement.textContent = '-';
                    supportElement.href = '#';
                }
            }
        }
    }, CONFIG.DEBOUNCE_DELAY);
}

/**
 * Update search results count display
 */
function updateSearchResultsCount() {
    const countContainer = document.getElementById('search-results-count');
    const resultsText = document.getElementById('results-text');
    
    if (!countContainer || !resultsText) return;
    
    const total = AppState.data.length;
    const filtered = AppState.filteredData.length;
    const query = AppState.searchQuery;
    
    if (query && query.trim()) {
        if (filtered > 0) {
            resultsText.textContent = `Found ${filtered} of ${total} applications`;
        } else {
            resultsText.textContent = `Found 0 of ${total} applications`;
        }
        countContainer.classList.remove('hidden');
    } else {
        countContainer.classList.add('hidden');
    }
}

/**
 * Filter by environment
 * 
 * @param {string} environment - Environment to filter by ('all', 'PROD', 'STAGING', 'DEV')
 */
function filterByEnvironment(environment) {
    AppState.environmentFilter = environment;
    
    // Update button states
    document.querySelectorAll('.env-filter-btn').forEach(btn => {
        if (btn.dataset.env === environment) {
            btn.classList.add('active', 'bg-primary', 'text-white');
            btn.classList.remove('bg-emerald-100', 'text-emerald-700', 
                                'bg-amber-100', 'text-amber-700',
                                'bg-gray-100', 'text-gray-700');
        } else {
            btn.classList.remove('active', 'bg-primary', 'text-white');
            // Restore original classes based on environment
            const env = btn.dataset.env;
            if (env === 'PROD') {
                btn.classList.add('bg-emerald-100', 'text-emerald-700');
            } else if (env === 'STAGING') {
                btn.classList.add('bg-amber-100', 'text-amber-700');
            } else if (env === 'DEV') {
                btn.classList.add('bg-gray-100', 'text-gray-700');
            }
        }
    });
    
    AppState.updateFilteredData();
    populateApplicationList();
    updateStatistics();
    
    // Show/hide clear filter button
    const clearBtn = document.getElementById('clear-filter-btn');
    if (clearBtn) {
        if (environment !== 'all' || AppState.searchQuery) {
            clearBtn.classList.remove('hidden');
        } else {
            clearBtn.classList.add('hidden');
        }
    }
    
    // If currently viewing an application, re-display it with filtered instances
    if (AppState.currentApp) {
        const appName = AppState.currentApp['Application Name'];
        const allInstances = AppState.data.filter(a => a['Application Name'] === appName);
        // Get the first matching instance or the first instance if filter is 'all'
        const firstMatchingInstance = environment === 'all' 
            ? allInstances[0]
            : allInstances.find(inst => {
                const env = inst.Environment || inst['Machine Type'] || '';
                return env === environment;
            }) || allInstances[0];
        
        if (firstMatchingInstance) {
            displayApplicationDetails(firstMatchingInstance, allInstances);
        }
    } else if (AppState.filteredData.length > 0) {
        // Display first result if available - check for multiple instances
        const firstApp = AppState.filteredData[0];
        const appName = firstApp['Application Name'];
        // Get all instances from full data, not just filtered results
        const allInstances = AppState.data.filter(a => a['Application Name'] === appName);
        displayApplicationDetails(firstApp, allInstances);
    }
}


/**
 * Clear all filters
 */
function clearFilters() {
    AppState.searchQuery = '';
    AppState.environmentFilter = 'all';
    
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.value = '';
    }
    
    filterByEnvironment('all');
}

// ============================================================================
// ERROR HANDLING & UI FEEDBACK
// ============================================================================

/**
 * Show error message
 * 
 * @param {string} message - Error message to display
 */
function showError(message) {
    const errorContainer = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    
    if (errorContainer && errorText) {
        errorText.textContent = message;
        errorContainer.classList.remove('hidden');
    }
    
    console.error('Application Error:', message);
}

/**
 * Hide error message
 */
function hideError() {
    const errorContainer = document.getElementById('error-message');
    if (errorContainer) {
        errorContainer.classList.add('hidden');
    }
}

/**
 * Show loading indicator
 * 
 * @param {boolean} show - Whether to show or hide loading
 */
function showLoading(show) {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator) {
        if (show) {
            loadingIndicator.classList.remove('hidden');
        } else {
            loadingIndicator.classList.add('hidden');
        }
    }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Escape HTML to prevent XSS
 * 
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================================================
// EVENT HANDLERS & INITIALIZATION
// ============================================================================

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Search input
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', performSearch);
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                performSearch();
            }
        });
    }
    
    // Search button
    const searchBtn = document.getElementById('search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', performSearch);
    }
    
    // Environment filter buttons
    document.querySelectorAll('.env-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            filterByEnvironment(btn.dataset.env);
        });
    });
    
    // Clear filter button
    const clearBtn = document.getElementById('clear-filter-btn');
    if (clearBtn) {
        clearBtn.addEventListener('click', clearFilters);
    }
    
    // Refresh button
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            await initialize();
        });
    }
}

/**
 * Initialize application
 */
async function initialize() {
    try {
        AppState.init();
        
        // Load data
        const data = await loadCSVData();
        
        if (data.length === 0) {
            showError('No application data available. Please check the CSV file.');
            return;
        }
        
        // Update UI
        AppState.updateFilteredData();
        populateApplicationList();
        updateStatistics();
        
        // Display first application - check for multiple instances
        if (AppState.filteredData.length > 0) {
            const firstApp = AppState.filteredData[0];
            const appName = firstApp['Application Name'];
            // Get all instances from full data, not just filtered results
            const allInstances = AppState.data.filter(a => a['Application Name'] === appName);
            displayApplicationDetails(firstApp, allInstances);
        }
        
        console.log('✓ Application initialized successfully');
    } catch (error) {
        console.error('Initialization error:', error);
        showError(`Failed to initialize: ${error.message}`);
    }
}

// ============================================================================
// INITIALIZE ON PAGE LOAD
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    initialize();
});
