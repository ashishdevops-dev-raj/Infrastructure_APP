# Infrastructure Application Information Portal

A modern, enterprise-ready web application for managing and viewing infrastructure application details, services, and ownership information. The application fetches data from a CSV file, converts it to JSON, and displays it in an interactive, responsive dashboard.

**Repository**: [https://github.com/ashishdevops-dev-raj/Infrastructure_APP.git](https://github.com/ashishdevops-dev-raj/Infrastructure_APP.git)

## 🎯 Key Features

### Core Functionality
- ✅ **Enhanced CSV to JSON Conversion**: Robust parsing with error handling for quoted values, commas, and malformed data
- ✅ **Real-time Search & Filtering**: Search by Application Name, VM IP, Hostname, Services, Owner Details, or Support Details
- ✅ **Multiple Instances Support**: Display all instances when an application name appears multiple times with different configurations
- ✅ **Interactive Dashboard**: 
  - Scrollable application list with active item highlighting
  - Environment badges (PROD=Green, STAGING=Amber, DEV=Gray) based on Machine Type
  - Dynamic application detail view with accordion for multiple instances
  - Statistics panel with environment breakdown
- ✅ **Environment Filtering**: Filter applications by PROD, STAGING, or DEV (filters by Machine Type field)
- ✅ **Responsive Design**: Optimized for desktop, tablet, and mobile devices
- ✅ **Error Handling**: Comprehensive error handling for missing data, invalid formats, and network issues
- ✅ **Performance Optimized**: Debounced search, efficient DOM updates, modular code structure

## 📁 Project Structure

```
Infrastructure_app/
├── index.html                # Main HTML page
├── app-data.csv              # CSV data file
├── styles/
│   └── main.css             # Enhanced stylesheet with animations
├── js/
│   └── main.js              # Refactored, modular JavaScript
├── .gitignore               # Git ignore file
└── README.md                # This file
```

## 🛠 Technologies Used

- **HTML5**: Semantic, accessible markup
- **CSS3**: Custom styles with animations and responsive design
- **JavaScript (ES6+)**: Modular, maintainable code with error handling
- **Tailwind CSS**: Utility-first CSS framework (via CDN)
- **Material Symbols**: Modern icon library
- **Python HTTP Server**: Local development server

## 🚀 Quick Start

### Prerequisites
- Python 3.x
- Modern web browser

### Local Development

1. **Start the server**
   ```bash
   python -m http.server 8000
   ```

2. **Open in browser**
   ```
   http://localhost:8000/index.html
   ```

3. **Stop the server**
   - Press `Ctrl + C` in terminal

For detailed deployment instructions, see the Deployment section below.

## 📊 Data Format

### CSV Structure

The `app-data.csv` file must follow this format:

```csv
Application Name,VM IP,Machine Type,Hostname,Services,Owner Details,Support Details
```

### Required Fields
- `Application Name` - Display name (can have multiple entries for different instances)
- `VM IP` - IPv4 address

### Optional Fields
- `Machine Type` - Environment value (PROD, STAGING, DEV) or OS description
- `Hostname` - Server hostname
- `Services` - Comma-separated services (use quotes if containing commas)
- `Owner Details` - Responsible team or person
- `Support Details` - Support contact email or name

**Note**: The `Machine Type` field is used for environment filtering. Values should be PROD, STAGING, or DEV for filtering to work correctly.

### Example
```csv
Application Name,VM IP,Machine Type,Hostname,Services,Owner Details,Support Details
Pacman,123.23.234.11,PROD,LB,Docker,Raj,Abhi
IFMS,123.23.234.12,PROD,Backend,Java,Ashish,Rajeeb
IFMS,123.23.234.25,PROD,Backend1,Java,Ashish,Rajeeb
IFMS,123.23.234.229,DEV,Backend & WEB,"Java and html",Ashish,Rajeeb
```

**Multiple Instances**: You can have multiple rows with the same `Application Name` to represent different instances. The application will automatically group and display them together.

See the Data Format section above for CSV structure details.

## 💻 Usage

### Searching Applications

1. **Real-time Search**: Type in the search box - results update automatically (300ms debounce)
2. **Search Fields**: Search by Application Name, VM IP, Hostname, Services, Owner Details, or Support Details
3. **Search Results**: View count of matching applications
4. **Case Insensitive**: Search works regardless of case (e.g., "ifms" matches "IFMS")

### Filtering

1. **Environment Filter**: Click PROD, STAGING, or DEV buttons (filters by Machine Type field)
2. **Filter Location**: Environment filter is located above the search bar
3. **Clear Filters**: Click "Clear Filter" to reset all filters
4. **Combined Filters**: Use search + environment filter together for precise results
5. **Instance Filtering**: When viewing applications with multiple instances, the filter applies to individual instances

### Viewing Details

- **Click** any application in the sidebar to view details
- **Search** for an application to automatically display it
- **Active Item**: Currently selected application is highlighted
- **Multiple Instances**: If an application has multiple instances, they are displayed in an accordion view with tabs for easy navigation
- **Instance Count**: Shows "X of Y instances" when some instances are filtered out

### Statistics

- **Total Apps**: Total number of applications
- **Environment Breakdown**: Count of apps per environment
- **Filtered Results**: Shows count when filters are active

## 🔧 Code Architecture

### Modular Structure

The JavaScript is organized into logical modules:

1. **Configuration & Constants**: App configuration
2. **State Management**: Centralized application state
3. **CSV Parsing**: Robust CSV to JSON conversion
4. **UI Updates**: DOM manipulation and rendering
5. **Search & Filtering**: Search and filter logic
6. **Error Handling**: User-friendly error messages
7. **Utilities**: Helper functions

### Key Functions

- `csvToJSON()` - Enhanced CSV parser with error handling
- `parseCSVLine()` - Handles quoted values and commas
- `loadCSVData()` - Fetches and loads CSV data
- `displayApplicationDetails()` - Updates application card, handles single and multiple instances
- `displayMultipleInstances()` - Shows accordion view for applications with multiple instances
- `displaySingleInstance()` - Shows standard view for single instance
- `populateApplicationList()` - Renders sidebar list
- `performSearch()` - Real-time search with debouncing (300ms)
- `filterByEnvironment()` - Environment filtering by Machine Type field
- `updateStatistics()` - Updates statistics panel with environment counts
- `switchInstance()` - Switches between instances in multiple instance view
- `toggleInstance()` - Toggles accordion sections for instances

## 🎨 UI/UX Features

### Implemented
- ✅ Real-time search with debouncing (300ms)
- ✅ Environment filtering with visual feedback (filters by Machine Type)
- ✅ Multiple instances support with accordion and tab navigation
- ✅ Statistics panel with environment breakdown
- ✅ Loading indicators
- ✅ Error messages with icons
- ✅ Responsive design (mobile, tablet, desktop)
- ✅ Active item highlighting
- ✅ Smooth animations and transitions
- ✅ Instance count indicator when filtering multiple instances

### Suggested Enhancements
- Dark mode toggle
- Advanced filtering (multi-select, presets)
- Data visualization (charts, graphs)
- Export functionality (CSV, JSON, PDF)
- Copy to clipboard
- Keyboard shortcuts
- URL state management
- And more...

## 🐛 Error Handling

The application includes comprehensive error handling:

- **CSV Loading Errors**: Network failures, file not found
- **Parsing Errors**: Invalid format, missing headers, malformed data
- **Missing Elements**: Graceful degradation if DOM elements missing
- **Empty Data**: User-friendly messages for empty states
- **Validation**: Required field validation with clear messages

All errors are logged to console and displayed to users with helpful messages.

## 📱 Responsive Design

- **Mobile** (< 640px): Single column, stacked layout, optimized touch targets
- **Tablet** (641px - 1024px): Adjusted grid spacing
- **Desktop** (> 1024px): Full two-column layout with sidebar

## 🔒 Security Features

- **XSS Protection**: All user input is escaped
- **Safe DOM Updates**: No innerHTML with user data
- **Input Validation**: CSV data validation before processing

## 📈 Performance

- **Debounced Search**: Reduces unnecessary updates (300ms delay)
- **Efficient DOM Updates**: Minimal re-renders
- **Optimized Parsing**: Fast CSV to JSON conversion
- **Lazy Rendering**: Only visible items rendered

## 🧪 Testing

### Manual Testing Checklist
- [ ] CSV loads correctly
- [ ] Search works for all fields
- [ ] Environment filters work
- [ ] Statistics update correctly
- [ ] Responsive on mobile
- [ ] Error messages display
- [ ] Loading indicators show

### Browser Compatibility
- ✅ Chrome (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Edge (latest)
- ✅ Mobile browsers

## 📚 Documentation

All documentation is included in this README. For additional information:
- **CSV Format**: See Data Format section above
- **Deployment**: See Deployment section below
- **Usage**: See Usage section above
- **Architecture**: See Code Architecture section above

## 🚀 Deployment

### Quick Deploy Options

1. **GitHub Pages**: 
   - Repository: [https://github.com/ashishdevops-dev-raj/Infrastructure_APP.git](https://github.com/ashishdevops-dev-raj/Infrastructure_APP.git)
   - Enable GitHub Pages in repository settings
   - Select main branch and / (root) folder
2. **Netlify**: Drag and drop folder or connect GitHub repo
3. **Vercel**: Connect GitHub repository
4. **Static Hosting**: Upload to any static host

### Detailed Deployment Instructions

#### GitHub Pages
1. Push code to GitHub repository
2. Go to repository Settings → Pages
3. Select source: `main` branch, `/ (root)` folder
4. Save and wait for deployment
5. Access at: `https://ashishdevops-dev-raj.github.io/Infrastructure_APP/`

#### Netlify
1. Drag and drop the project folder to Netlify
2. Or connect GitHub repository
3. Deploy automatically

#### Vercel
1. Import GitHub repository
2. Configure build settings (no build needed for static site)
3. Deploy

#### Local Production Server
```bash
# Using Python
python -m http.server 8000

# Using Node.js (if http-server installed)
npx http-server -p 8000

# Using PHP
php -S localhost:8000
```

## 🤝 Contributing

1. Follow the existing code structure
2. Add comments for complex logic
3. Test on multiple browsers
4. Ensure responsive design
5. Update documentation

## 📝 License

This project is open source and available for use.

## 🆘 Support & Troubleshooting

### Common Issues

**Data not loading?**
- Check CSV file exists and is accessible
- Verify CSV format matches schema
- Check browser console for errors

**Search not working?**
- Hard refresh browser (Ctrl+Shift+R)
- Check JavaScript is enabled
- Verify search input element exists

**Statistics not updating?**
- Check CSV has valid data
- Verify environment values are correct (PROD/STAGING/DEV)
- Check browser console for errors

For more troubleshooting, see the main README troubleshooting section.

---

**Built with ❤️ using modern web technologies**
