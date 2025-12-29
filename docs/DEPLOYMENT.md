# Deployment Guide

## Local Development with Python HTTP Server

### Prerequisites

- Python 3.x installed
- Modern web browser (Chrome, Firefox, Edge, Safari)
- All project files in the same directory

### Step-by-Step Deployment

1. **Navigate to project directory**
   ```bash
   cd Infrastructure_app
   ```

2. **Start the HTTP server**
   ```bash
   # Default port 8000
   python -m http.server 8000
   
   # Or specify a different port
   python -m http.server 8080
   ```

3. **Access the application**
   ```
   http://localhost:8000/app-info.html
   ```

4. **Stop the server**
   - Press `Ctrl + C` in the terminal

### Alternative: Using Python 2.x

If you're using Python 2.x:
```bash
python -m SimpleHTTPServer 8000
```

### Alternative: Using Node.js

If you prefer Node.js:
```bash
# Install http-server globally
npm install -g http-server

# Run the server
http-server -p 8000
```

### Alternative: Using PHP

If you have PHP installed:
```bash
php -S localhost:8000
```

## Production Deployment

### Option 1: Static Hosting (Recommended)

Deploy to any static hosting service:

- **Netlify**: Drag and drop the folder
- **Vercel**: Connect GitHub repository
- **GitHub Pages**: Push to `gh-pages` branch
- **AWS S3 + CloudFront**: Upload files to S3 bucket
- **Azure Static Web Apps**: Deploy via Azure CLI

### Option 2: Web Server (Apache/Nginx)

1. **Copy files to web root**
   ```bash
   cp -r Infrastructure_app/* /var/www/html/
   ```

2. **Configure web server** (if needed)
   - Ensure `.htaccess` allows CSV files (Apache)
   - Configure CORS headers if needed

3. **Access via domain**
   ```
   http://yourdomain.com/app-info.html
   ```

### Option 3: Docker Container

Create a `Dockerfile`:
```dockerfile
FROM nginx:alpine
COPY . /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Build and run:
```bash
docker build -t infra-portal .
docker run -p 8080:80 infra-portal
```

## Environment Configuration

### Development
- CSV file: `app-data.csv` (local)
- No backend required
- CORS not needed for local development

### Production
- Ensure CSV file is accessible
- Configure CORS if loading from different domain
- Consider converting CSV to JSON for better performance
- Enable gzip compression for static files

## Troubleshooting

### Port Already in Use
```bash
# Find process using port 8000
netstat -ano | findstr :8000  # Windows
lsof -i :8000                 # Mac/Linux

# Use different port
python -m http.server 8080
```

### CSV File Not Loading
- Check file path is correct
- Verify file permissions
- Check browser console for CORS errors
- Ensure file is in same directory as HTML

### JavaScript Not Working
- Hard refresh browser (Ctrl+Shift+R)
- Check browser console for errors
- Verify script path in HTML
- Check for JavaScript errors

## Performance Optimization

1. **Enable Gzip Compression**
   - Configure web server to compress static files
   - Reduces file size by 60-80%

2. **Use CDN for Assets**
   - Move Tailwind CSS to CDN (already done)
   - Consider CDN for fonts

3. **Cache Static Assets**
   - Set appropriate cache headers
   - Use version query strings for cache busting

4. **Minify Files** (for production)
   - Minify JavaScript
   - Minify CSS
   - Remove comments

## Security Considerations

1. **CSV File Access**
   - Consider authentication for production
   - Restrict file access if sensitive data

2. **XSS Protection**
   - All user input is escaped (already implemented)
   - No eval() or innerHTML with user data

3. **CORS Configuration**
   - Configure CORS headers if needed
   - Restrict to specific domains

## Monitoring

- Monitor CSV file size (keep under 10MB for best performance)
- Track application load times
- Monitor error rates in browser console
- Set up logging for production errors

