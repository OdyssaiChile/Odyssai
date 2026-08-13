-- =============================================================================
-- OdyssAI · Origen "teléfono"
--
-- Una parte de los pacientes de una clínica llama por teléfono: no llegan por
-- WhatsApp ni caminando. Saber de dónde viene cada uno es lo que después
-- permite decidir dónde invertir en captación.
--
-- Va en su propia migración a propósito. PostgreSQL no permite usar un valor
-- nuevo de un enum dentro de la misma transacción en que se agrega, así que
-- mezclarlo con las tablas o funciones que lo usan produce un error que solo
-- aparece al desplegar.
-- =============================================================================

alter type public.origen_paciente add value if not exists 'telefono' after 'web';
