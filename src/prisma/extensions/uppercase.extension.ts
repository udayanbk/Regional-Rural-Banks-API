//-----------------------------not implemented-----------------------
//-------------------------------------------------------------------

import { Prisma } from '../../generated/prisma/client.js';

const uppercaseFields: Record<string, string[]> = {
    milestoneLog: ['insurerType'],
    spForm: ['compositeOrGeneral'],
    corDump: ['insurerType'],
    iiiDump: ['insurerType'],
};

function transformData(model: string, data: any): any {
    if (!data || typeof data !== 'object') return data;

    const fields = uppercaseFields[model] || [];

    for (const field of fields) {
        if (typeof data[field] === 'string') {
            data[field] = data[field].trim().toUpperCase();
        }
    }

    return data;
}

export const uppercaseExtension = Prisma.defineExtension({
    name: 'uppercase-fields',
    query: {
        $allModels: {
            async create({ model, args, query }) {
                args.data = transformData(model, args.data);
                return query(args);
            },

            async update({ model, args, query }) {
                args.data = transformData(model, args.data);
                return query(args);
            },

            async createMany({ model, args, query }) {
                if (Array.isArray(args.data)) {
                    args.data = args.data.map(data =>
                        transformData(model, data)
                    );
                } else {
                    args.data = transformData(model, args.data);
                }

                return query(args);
            },

            async upsert({ model, args, query }) {
                args.create = transformData(model, args.create);
                args.update = transformData(model, args.update);
                return query(args);
            },
        },
    },
});
