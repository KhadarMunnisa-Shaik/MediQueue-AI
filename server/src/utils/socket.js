import { Server } from 'socket.io';
import { verifyToken } from '../middleware/auth.js';

let ioInstance = null;

export const initializeSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5174',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Socket authentication middleware
  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      return next(new Error('Authentication error: Token required'));
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return next(new Error('Authentication error: Invalid token'));
    }

    socket.user = decoded;
    next();
  });

  ioInstance.on('connection', (socket) => {
    const { id, role, hospitalId } = socket.user;
    // console.log(`[Socket.IO] Connected: ${socket.id} (User: ${id}, Role: ${role})`);

    // Join user-specific private room
    socket.join(`user:${id}`);

    // If patient, join patient room
    if (role === 'PATIENT') {
      socket.join(`patient:${id}`);
    }

    // If admin, join hospital admin room
    if (role === 'ADMIN') {
      socket.join('admin:all');
      if (hospitalId) {
        socket.join(`admin:hospital:${hospitalId}`);
      }
    }

    socket.on('join_doctor_queue', ({ doctorId } = {}) => {
      if (
        role === 'DOCTOR' &&
        socket.user.doctorId &&
        doctorId === socket.user.doctorId
      ) {
        socket.join(`doctor_queue:${socket.user.doctorId}`);
      }
    });

    socket.on('leave_doctor_queue', ({ doctorId } = {}) => {
      if (
        role === 'DOCTOR' &&
        socket.user.doctorId &&
        doctorId === socket.user.doctorId
      ) {
        socket.leave(`doctor_queue:${socket.user.doctorId}`);
      }
    });

    socket.on('disconnect', () => {
      // console.log(`[Socket.IO] Disconnected: ${socket.id}`);
    });
  });

  return ioInstance;
};

export const getIO = () => {
  return ioInstance;
};

// Real-time broadcast helpers
export const emitQueueUpdate = (doctorId, data) => {
  if (ioInstance) {
    ioInstance.to(`doctor_queue:${doctorId}`).emit('QUEUE_UPDATE', data);
    ioInstance.to('admin:all').emit('ADMIN_QUEUE_UPDATE', { doctorId, ...data });
  }
};

export const emitPatientNotification = (userId, notification) => {
  if (ioInstance) {
    ioInstance.to(`user:${userId}`).emit('NEW_NOTIFICATION', notification);
  }
};

export const emitEmergencyAlert = (emergencyData) => {
  if (ioInstance) {
    ioInstance.emit('EMERGENCY_ALERT', emergencyData);
  }
};
