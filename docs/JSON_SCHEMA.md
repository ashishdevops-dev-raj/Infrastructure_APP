# JSON Schema for Application Data

This document describes the JSON schema for application data converted from CSV format.

## Schema Definition

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "Application Data Schema",
  "type": "array",
  "items": {
    "type": "object",
    "required": [
      "Application Name",
      "Application ID",
      "IP Address",
      "Environment"
    ],
    "properties": {
      "Application Name": {
        "type": "string",
        "description": "Name of the application",
        "minLength": 1,
        "maxLength": 200,
        "example": "Jira System Enterprise"
      },
      "Application ID": {
        "type": "string",
        "description": "Unique identifier for the application",
        "pattern": "^[A-Z0-9-]+$",
        "example": "APP-2024-891"
      },
      "IP Address": {
        "type": "string",
        "description": "VM IP address",
        "pattern": "^(?:[0-9]{1,3}\\.){3}[0-9]{1,3}$",
        "example": "192.168.1.50"
      },
      "Environment": {
        "type": "string",
        "description": "Deployment environment",
        "enum": ["PROD", "STAGING", "DEV"],
        "example": "PROD"
      },
      "Hostname": {
        "type": "string",
        "description": "Server hostname",
        "pattern": "^[a-zA-Z0-9.-]+$",
        "example": "vps-jira-01.org.local"
      },
      "Machine Type": {
        "type": "string",
        "description": "Operating system and version",
        "example": "Linux / Ubuntu 20.04 LTS"
      },
      "Services": {
        "type": "string",
        "description": "Comma-separated list of services running on the application",
        "example": "Jira Core, Nginx, PostgreSQL"
      },
      "Owner Team": {
        "type": "string",
        "description": "Team responsible for the application",
        "example": "IT Operations"
      },
      "Support Contact": {
        "type": "string",
        "description": "Support email address",
        "format": "email",
        "example": "support@org.com"
      }
    }
  }
}
```

## Example JSON Data

```json
[
  {
    "Application Name": "Jira System Enterprise",
    "Application ID": "APP-2024-891",
    "IP Address": "192.168.1.50",
    "Environment": "PROD",
    "Hostname": "vps-jira-01.org.local",
    "Machine Type": "Linux / Ubuntu 20.04 LTS",
    "Services": "Jira Core, Nginx, PostgreSQL",
    "Owner Team": "IT Operations",
    "Support Contact": "support@org.com"
  },
  {
    "Application Name": "Internal Wiki",
    "Application ID": "APP-2024-895",
    "IP Address": "10.0.2.10",
    "Environment": "PROD",
    "Hostname": "vps-wiki-01.org.local",
    "Machine Type": "Linux / Debian 11",
    "Services": "MediaWiki, Apache, MySQL",
    "Owner Team": "Knowledge",
    "Support Contact": "knowledge-support@org.com"
  }
]
```

## Field Descriptions

### Required Fields

- **Application Name** (string, required): The display name of the application
- **Application ID** (string, required): Unique identifier, typically follows pattern `APP-YYYY-XXX`
- **IP Address** (string, required): IPv4 address of the virtual machine
- **Environment** (string, required): Must be one of: `PROD`, `STAGING`, `DEV`

### Optional Fields

- **Hostname** (string, optional): Fully qualified domain name of the server
- **Machine Type** (string, optional): Operating system and version information
- **Services** (string, optional): Comma-separated list of services. If containing commas, must be quoted in CSV
- **Owner Team** (string, optional): Team or department responsible for the application
- **Support Contact** (string, optional): Email address for support requests

## Data Validation Rules

1. **Application ID**: Should be unique across all records
2. **IP Address**: Must be a valid IPv4 address format
3. **Environment**: Case-sensitive, must match exactly: PROD, STAGING, or DEV
4. **Services**: If multiple services, separate with commas. In CSV, enclose in quotes if services contain commas
5. **Support Contact**: Should be a valid email format (validated in application)

## CSV to JSON Conversion Notes

- Headers are case-sensitive and must match exactly
- Empty values are converted to empty strings
- Leading/trailing whitespace is trimmed
- Quoted values in CSV preserve internal commas
- Empty lines are skipped
- Rows with missing required fields are skipped with a warning

## Usage in Application

The JSON data is used to:
- Populate the application list sidebar
- Display detailed application information
- Filter and search applications
- Generate statistics (total apps, environment counts)
- Support real-time search functionality

