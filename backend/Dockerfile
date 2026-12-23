# Use a base image with the desired runtime
FROM node:latest

# Set the working directory inside the container
WORKDIR /app

# Copy package.json and package-lock.json to the working directory
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the application code to the working directory
COPY . .

#perform build for this
RUN npm run build

# Expose the port on which the backend will run
EXPOSE 5000

# Start the backend application
CMD ["npm", "start"]